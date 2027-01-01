# Localhost and production feature parity

- All implemented business features must work the same on localhost and the live storefront. Use the same business logic and service integrations with the standard `npm.cmd run dev` and `npm.cmd run build` commands. Do not require environment-specific feature flags, activation steps, or special commands.
- Environment-specific settings may handle hosting needs such as routing, asset paths, and base URLs. Keep security controls, authentication, validation, and legitimate business availability requirements in every environment.
- Verify business changes in normal localhost development and a local preview of the production build. Do not place real production orders during verification without explicit approval.
