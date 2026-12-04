---
external: false
featured: true
title: "The Forgotten Foundation of Cryptography: Randomness"
description: "What a five-year hardware wallet vulnerability teaches us about cryptographic security in the post-quantum era — a practical investigation in Java 21."
date: 2026-12-04
ogImagePath: "/images/forgotten-entropy/og.png"
categories:
  - Security Engineering
tags:
  - cryptography
  - randomness
  - entropy
  - post-quantum
  - java
  - security
references:
  - title: "Coinkite: COLDCARD Seed-Generation Postmortem Announcement (Nov 24, 2026)"
    url: "https://blog.coinkite.com/coldcard-postmortem-published/"
  - title: "Coinkite: COLDCARD Seed-Generation Incident Postmortem PDF (Nov 23, 2026)"
    url: "https://blog.coinkite.com/reports/coldcard-seed-generation-incident-postmortem-2026-11-23.pdf"
  - title: "Coinkite: Technical Deep Dive into the Entropy Issue (Jul 30, 2026)"
    url: "https://blog.coinkite.com/entropy-technical-backgrounder/"
  - title: "Keylabs: COLDCARD Seed Generation Review v1.0 PDF (Oct 15, 2026)"
    url: "https://blog.coinkite.com/reports/coldcard-seed-generation-review-keylabs-2026-10-15.pdf"
  - title: "Block Engineering: Predictable RNG Fallback and 32-Bit Reseed in COLDCARD Firmware (Jul 30, 2026)"
    url: "https://engineering.block.xyz/blog/predictable-rng-fallback-and-32-bit-reseed-in-coldcard-firmware"
  - title: "NIST IR 8547: Transition to Post-Quantum Cryptography Standards (Oct 27, 2026)"
    url: "https://csrc.nist.gov/pubs/ir/8547/final"
  - title: "NIST FIPS 203: Module-Lattice-Based Key-Encapsulation Mechanism Standard (ML-KEM)"
    url: "https://csrc.nist.gov/pubs/fips/203/final"
  - title: "NIST FIPS 204: Module-Lattice-Based Digital Signature Standard (ML-DSA)"
    url: "https://csrc.nist.gov/pubs/fips/204/final"
  - title: "NIST SP 800-90A Rev. 1, 800-90B, and 800-90C (Random Bit Generation)"
    url: "https://csrc.nist.gov/pubs/sp/800/90/c/final"
  - title: "IETF RFC 4086: Randomness Requirements for Security"
    url: "https://www.rfc-editor.org/rfc/rfc4086"
  - title: "Companion Repository: leventozen/the-forgotten-entropy"
    url: "https://github.com/leventozen/the-forgotten-entropy"
---

*What a five-year hardware wallet vulnerability teaches us about cryptographic security in the post-quantum era.*

On October 27, 2026, NIST published its roadmap for transitioning to post-quantum cryptography (NIST IR 8547). Less than a month later, on November 24, Coinkite published the postmortem of a vulnerability that had gone unnoticed in its COLDCARD hardware wallets for more than five years.

The two publications address very different problems, but reading them together raises an important engineering question: as we replace cryptographic algorithms to defend against future quantum computers, how confident are we in the security properties that those algorithms already depend on?

In COLDCARD's case, attackers didn't need a quantum computer. They didn't need to break elliptic-curve cryptography or SHA-256, and they didn't even need access to the devices. The problem was how the private keys were generated. A configuration and linking error had quietly redirected wallet seed generation from a hardware random number generator to a general-purpose software generator.

The hardware was there. The firmware contained the correct implementation. The key-generation code simply wasn't using it.

![Intended key-generation path versus the path that actually executed inside the firmware.](/images/forgotten-entropy/entropy-path-architecture.svg)

To understand how this happened, I went through the firmware, the underlying dependencies, and the published technical reports. I also built five small Java experiments in [leventozen/the-forgotten-entropy](https://github.com/leventozen/the-forgotten-entropy) to explore how the same types of failures can occur in ordinary application code.

Before looking at the firmware, though, we need to understand why randomness matters so much in the first place.

## A 256-bit key isn't necessarily a 256-bit secret

Suppose I need a 256-bit AES key. Instead of using a cryptographically secure random number generator, I roll a six-sided die, get a `4`, and hash it using SHA-256:

```text
SHA-256("4")
4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a
```

I now have 256 bits of data that AES-256 will happily accept as a key. Looking at the output, there's nothing obviously wrong with it: the bytes appear random, and encryption and decryption will work exactly as expected.

But there are only six possible keys I could have generated. An attacker who knows how I generated the key and has a way to verify a guess doesn't need to search a 256-bit key space — they only need to hash the numbers 1 through 6.

This is the difference between key length and entropy. The key is 256 bits long, but the uncertainty introduced by a fair six-sided die is only about 2.58 bits. Hashing doesn't change that.

### Why min-entropy matters

Consider another generator. Half the time, it returns an all-zero 256-bit key; the other half, it returns a genuinely random one. Its Shannon entropy is approximately 129 bits, which might sound reassuring if we only look at average uncertainty.

But an attacker who tries the all-zero key first has a 50% chance of success. This generator has just one bit of min-entropy.

Min-entropy focuses on the probability of the most likely outcome rather than average uncertainty, which is why standards such as NIST SP 800-90B use it when evaluating entropy sources. The practical lesson is that we cannot determine the security of a cryptographic key simply by looking at its length or its appearance — we need to understand how it was generated.

### Doesn't an air gap protect against this?

An air gap is designed to prevent unauthorized communication with an isolated device. It makes extracting a private key through conventional network-based attacks considerably harder, but it doesn't prevent someone from guessing that key independently.

In public-key cryptography, an attacker often already has something against which a guess can be checked: a public key, a certificate, or a cryptocurrency address.

![Offline candidate verification using publicly available information.](/images/forgotten-entropy/offline-oracle-loop.svg)

If the underlying secret was generated securely, guessing it is computationally infeasible. If the generator produces secrets from a sufficiently small or predictable space, physical isolation cannot compensate for that weakness. The attacker doesn't need the device to disclose anything that wasn't already public.

## How three files broke COLDCARD's key generation

COLDCARD is a non-custodial Bitcoin hardware wallet (not an enterprise FIPS 140-3 HSM). Before March 2021, its firmware generated wallet seeds using its own STM32 hardware random number generator through `ckcc.rng_bytes()`.

In March 2021, Coinkite migrated its elliptic-curve implementation to Bitcoin Core's `libsecp256k1`, accessed through an embedded MicroPython wrapper called `libNgU`. As part of that change, seed generation switched from `ckcc.rng_bytes()` to `ngu.random.bytes()`.

The firmware compiled successfully. The devices booted normally. Users could generate wallets, receive funds, and sign transactions. The problem was hidden in the interaction between three source files across multiple dependencies.

![The relationship between COLDCARD, libNgU, and MicroPython that silently linked seed generation to a software PRNG.](/images/forgotten-entropy/three-file-bug.svg)

### 1. The board configuration

COLDCARD already had its own hardware RNG driver, so its board configuration (`mpconfigboard.h`) disabled MicroPython's built-in RNG support:

```c
// We have our own version of this code.
#define MICROPY_HW_ENABLE_RNG (0)
```

The intention was to use COLDCARD's own implementation instead.

### 2. The compile-time guard

Inside `libNgU` (`ngu/random.c`), there was a guard intended to prevent compilation without a hardware RNG:

```c
extern uint32_t rng_get(void);

#ifndef MICROPY_HW_ENABLE_RNG
#error "get a HW TRNG plz"
#endif
```

The distinction here is small but important: `#ifndef` checks whether a macro is defined, not whether its value is nonzero. Since `MICROPY_HW_ENABLE_RNG` was defined as `0`, the guard didn't raise an error.

### 3. The implementation selected by the linker

MicroPython (`ports/stm32/rng.c`), on the other hand, checked the value of the macro using `#if`. With the flag set to zero, it compiled a general-purpose software PRNG called Yasmarang, exporting a function named `rng_get()`.

COLDCARD's own hardware RNG driver exported different function names, including `random32()` and `random_buffer()`. The linker therefore had a perfectly valid function to resolve — no missing symbol, no duplicate symbol, and no compilation failure. It just wasn't the function that key generation was supposed to call.

The hardware RNG was still present in the firmware and available to other parts of the system. Wallet seed generation, however, was using the software generator instead. Each file looked reasonable when read in isolation; the security failure emerged from how they were connected.

### Additional randomness, reduced to 32 bits

Newer COLDCARD models (Mk4, Mk5, and Q) added randomness from Secure Elements to the boot process. Unfortunately, the reseeding implementation retained only four bytes from the resulting 256-bit digest:

```python
n = ngu.hash.sha256d(a + b)
n, = ustruct.unpack('I', n[0:4])
ngu.random.reseed(n)
```

Whatever entropy was present in the original inputs, this operation could contribute at most 32 bits through that reseed value. Adding another entropy source isn't necessarily enough on its own — we also need to examine what happens to that entropy between its origin and the generator's internal state.

According to Coinkite, affected firmware had been generating seeds this way since March 29, 2021 (v4.0.1). The first reported thefts began on July 29, 2026, and fixed firmware was released on July 31. Coinkite estimated approximately 40 bits of effective entropy for older devices and 72 bits for newer generations. These are vendor estimates, not independently established attack costs: Keylabs did not independently establish the entropy figures, and other technical analyses (including Block Engineering's July 30 report) have raised questions about how predictable device state may further reduce the search space.

The full extent of the losses and the identity of the attackers remain uncertain. There is also an important distinction between fixing the generator and fixing the consequences of using it: updating the firmware doesn't make previously generated weak keys secure. Unless protected by independent user entropy such as 50+ private dice rolls, affected keys need to be replaced.

## Reproducing the underlying problems in Java

Although the original vulnerability occurred in embedded C and MicroPython, none of its fundamental engineering problems are exclusive to embedded systems. I built five experiments using Java 21 and standard JDK APIs to explore the same principles.

All experiments use synthetic data and run offline. They are not implementations of the COLDCARD exploit and contain no cryptocurrency wallet derivation or recovery tooling. All experimental measurements below come from OpenJDK 21 running on an Apple M4. The complete implementation, JUnit 5 tests, and raw measurements are available in [leventozen/the-forgotten-entropy](https://github.com/leventozen/the-forgotten-entropy).

### Experiment A — Two keys that look equally random

Most Java developers are familiar with these two classes:

```java
byte[] weakKey = new byte[32];
new Random(seed).nextBytes(weakKey);

byte[] strongKey = new byte[32];
new SecureRandom().nextBytes(strongKey);
```

Both produce 32 bytes. Looking at their hexadecimal representations, there is no obvious way to distinguish them, yet their internal behavior is very different. `java.util.Random` uses a non-cryptographic generator with a 48-bit internal state, and generating 256 bits of output does not increase that state size.

In the first experiment, two distinct 64-bit seeds differing only in their upper 16 bits produced the exact same 256-bit output. I also tested whether observing two consecutive `nextInt()` outputs revealed enough state to predict the next unseen 256-bit key. Across 30 trials, the experiment predicted all 30 unseen keys exactly, with a median state-recovery time of 0.074 milliseconds.

| Measurement | Result |
| --- | ---: |
| Generated key length | 256 bits |
| Generator state | 48 bits |
| Successful predictions | 30 / 30 |
| Median recovery time | 0.074 ms |

This doesn't mean `SecureRandom` has a universal, fixed amount of entropy. Its behavior depends on the selected provider, the operating system, and the underlying entropy source (on my machine, Java selected `NativePRNG` from the `SUN` provider). The important distinction is not how many bytes either class returns, but the security properties of the generator producing those bytes.

### Experiment B — Recovering a secret without accessing its generator

The second experiment models the separation between an isolated device and an outside observer. One component (`AirGappedKeyGenerator`) generates a secret and exposes only a 32-byte public verification artifact; the other (`OfflineObserver`) never receives the secret or accesses the generator's internal state.

I deliberately constrained the generator to small synthetic domains and measured whether the observer could independently recover the original secret:

| Synthetic domain | Median recovery time |
| --- | ---: |
| 2^16 (65,536) | 3.42 ms |
| 2^18 (262,144) | 11.11 ms |
| 2^20 (1,048,576) | 48.15 ms |

All 45 synthetic secrets were recovered.

![Offline recovery time across the three synthetic domains.](/images/forgotten-entropy/experiment-b-offline-recovery.svg)

These timings are not estimates of how long it takes to recover a real Bitcoin wallet. Real wallet derivation involves substantially different cryptographic operations, computational costs, and search-space characteristics. The experiment demonstrates a narrower principle: isolating a generator doesn't prevent an outside observer from recovering secrets when the space of possible secrets is sufficiently weak and guesses can be verified independently.

### Experiment C — Can hashing compensate for weak randomness?

COLDCARD applied double SHA-256 to the bytes returned by its generator. Cryptographic hashes produce outputs that appear very different even when their inputs differ by just one bit — the avalanche effect — but producing random-looking output and producing new entropy are different things.

In the third experiment, I hashed all 65,536 values in a small 2^16 input domain using both SHA-256 and double SHA-256. The measured single-bit avalanche effect was 49.97%, almost exactly what we would expect from a well-behaved cryptographic hash. Yet both methods produced only 65,536 distinct outputs:

| Method | Distinct outputs |
| --- | ---: |
| SHA-256 | 65,536 |
| Double SHA-256 | 65,536 |

Double hashing increased the computational work required to evaluate a candidate (median recovery rose from 1.52 ms to 2.83 ms). It did not increase the number of possible secrets. This is the same principle as the six-sided die example: adding an independent, securely generated secret before hashing changes the situation because it introduces new uncertainty, and that additional entropy comes from the independent input rather than the hash function itself.

### Experiment D — When all your tests pass

This is the experiment most directly relevant to everyday backend engineering. Imagine a service that generates encryption keys through an `EntropySource` interface backed by two implementations: a secure implementation using `SecureRandom`, and a deliberately weak implementation used in our laboratory.

Now suppose the application checks whether a configuration property exists rather than whether it has the required value:

```java
if (!config.containsKey("entropy.secure.enabled")) {
    throw new EntropyConfigurationException("Missing required property");
}

boolean enabled = "true".equalsIgnoreCase(rawFlag) || "1".equals(rawFlag);
if (!enabled) {
    return new WeakLabPrngEntropySource(LAB_FALLBACK_SEED);
}
```

When I passed `entropy.secure.enabled=0`, the service started cleanly and the usual functional tests all passed: generated keys were 256 bits long, consecutive keys were different, the generated bytes passed a uniqueness check (28 distinct byte values), and AES-256-GCM encryption and decryption round-tripped without error. Starting a second service instance with the same configuration, however, produced the exact same key.

The fix is to reject invalid security configuration and unavailable required providers rather than silently selecting another implementation:

```java
public static EntropySource createFailClosed(EntropyConfig config) {
    String raw = config.get(EntropyConfig.KEY_SECURE_ENABLED);
    if (raw == null || (!raw.equalsIgnoreCase("true") && !raw.equals("1"))) {
        throw new EntropyConfigurationException(
            "Secure entropy must be explicitly enabled");
    }

    EntropySource source = resolveApprovedSecureRandom(config);
    verifyApprovedProvenance(source);
    return source;
}
```

More importantly, a negative-control test needs to prove that both invalid configuration and an unavailable provider fail closed:

```java
@Test
void failClosedRejectsDisabledFlagAndUnavailableProvider() {
    assertThrows(EntropyConfigurationException.class,
        () -> EntropySourceFactory.createFailClosed(
            EntropyConfig.of("entropy.secure.enabled", "0")));

    EntropyConfig missingProvider = new EntropyConfig(Map.of(
        "entropy.secure.enabled", "true",
        "entropy.secure.algorithm", "NON_EXISTENT_HW_DRBG",
        "entropy.secure.provider", "NON_EXISTENT_PROVIDER"));
    assertThrows(EntropyConfigurationException.class,
        () -> EntropySourceFactory.createFailClosed(missingProvider));
}
```

This is an architectural analogue of the COLDCARD failure, not a literal reproduction of its C code. The languages and dependency mechanisms differ, but the mistake is familiar: verifying that a configuration or dependency exists without verifying what it actually causes the system to execute.

### Experiment E — When predictable randomness looks better than SecureRandom

COLDCARD performed a simple sanity check on its generated seed bytes (`assert len(set(seed)) > 4`), and Keylabs later evaluated the defective generator against FIPS CRNGT, NIST SP 800-90B RCT/APT, and NIST SP 800-22. The generator passed those tests.

To explore why, I generated one million bytes from three different sources: Java's `SecureRandom`, Java's `Random` initialized with a fixed public seed (`0x0A8CE26FL`), and a deterministic SHA-256 counter stream initialized with the same public value. Anyone who knows that constant can reproduce the last two streams verbatim.

| Source | Empirical Shannon entropy (bits/byte) |
| --- | ---: |
| SecureRandom | 7.999817 |
| Random, fixed seed | 7.999813 |
| SHA-256, fixed seed and counter | 7.999850 |

![Byte-frequency distributions of the three generators across 1,000,000 bytes each.](/images/forgotten-entropy/experiment-e-statistical-indistinguishability.svg)

The completely deterministic SHA-256 stream achieved a slightly higher score than `SecureRandom` in this particular sample. That difference is ordinary sampling variation — not better randomness. What matters is that all three distributions look virtually indistinguishable despite having fundamentally different security properties. Statistical tests can detect hardware failures, biased output, and stuck registers, but an output distribution alone cannot establish whether someone else knows how to reproduce the sequence.

## Why didn't five years of security reviews catch this?

Between 2021 and 2026, COLDCARD had public source code, reproducible builds, signed firmware releases, and at least 15 independent review and security research efforts — including commissioned third-party reviews and an AI-assisted review that found other issues and led to security fixes. None of them identified the RNG linkage defect before it was exploited.

Rather than simply blaming reviewers, it is more useful to examine what the existing checks were actually verifying. Functional tests established that the firmware generated valid wallets and signed transactions. Statistical tests established that the generated bytes looked uniform. Reproducible builds established that the published firmware matched the source code. Even finding the hardware driver in the binary wasn't sufficient, because the driver was present and used by other parts of the firmware.

All of those checks provided useful information, yet none of them answered the specific question that mattered: **which implementation actually executes when this device generates a new private key?**

Coinkite's remediation removed the software fallback, corrected the compile-time guard, added build-time symbol verification (`rng-code-check`), and added a boot-time self-test. Keylabs subsequently verified the repaired path in both source code and signed firmware binaries (using a pre-fix image as a negative control). That is a stronger form of verification because it follows the security-critical operation through its dependencies and into the deployed artifact.

## What I would verify in a production system

The COLDCARD incident and the Java experiments point to concrete checks that apply well beyond hardware wallets:

- **Verify the active cryptographic provider.** In Java, inspect the actual JCA provider and algorithm selected at runtime. If your architecture requires a specific provider or security boundary, enforce it explicitly at startup. Provider identity alone doesn't prove entropy quality, but it can help detect unexpected provider selection.
- **Reject invalid security configuration.** A configuration property being present doesn't mean the intended behavior is enabled. Validate its parsed value and test invalid configurations explicitly.
- **Make fallback behavior explicit.** Software CSPRNGs backed by OS entropy are completely appropriate in many production systems; the failure mode is silently crossing a security boundary when a service was configured to require a hardened hardware or validated provider.
- **Inspect the deployed artifact.** For native applications, symbol and binary verification (`nm` / `objdump`) establish which implementation is actually linked across submodules. For JVM applications, inspect packaged dependencies and keep weak test implementations strictly out of production artifacts.
- **Test security assumptions, not just functionality.** A passing encryption round-trip shows that encrypt and decrypt agree, not that the key is unpredictable. Negative-control integration tests should prove that unsafe configurations and unavailable required providers fail closed.
- **Follow entropy through the entire pipeline.** Check initialization, reseeding, mixing, and type conversions to ensure truncation never reduces entropy below your target security strength.
- **Track key-generation provenance.** Recording the application or firmware version, creation time, and cryptographic provider metadata makes it possible to identify which keys must be rotated after an incident (without ever logging secret seed or entropy material).

---

These considerations also apply to post-quantum cryptography. ML-DSA (FIPS 204) derives its key pair from a 32-byte random seed, and ML-KEM (FIPS 203) also depends on securely generated random inputs. The mathematics changes, but the dependency on unpredictable randomness remains.

The transition to post-quantum cryptography is an opportunity to revisit not only our choice of algorithms, but also entropy sources, provider selection, fallback behavior, and key-generation paths.

COLDCARD's algorithms worked, its tests passed, and its builds were reproducible. The failure was in how those components were connected.

A quantum-resistant algorithm still needs an unpredictable key.

---

All five Java 21 experiments, JUnit 5 tests, raw measurements, and research notes are available in the companion repository: [leventozen/the-forgotten-entropy](https://github.com/leventozen/the-forgotten-entropy).
