# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-03-25

### Added

- Initial release
- `IntegerId` value object with validation and immutability
- `encode()` function to convert IntegerId to Version 8 UUID
- `decode()` function to convert Version 8 UUID back to IntegerId
- Full test suite with 36 official test vectors
- Dual ESM/CJS output via tsup

[1.0.0]: https://github.com/wickedbyte/int-to-uuid-ts/releases/tag/v1.0.0
