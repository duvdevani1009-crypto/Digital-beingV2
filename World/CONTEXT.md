# Virtual space
Read [world](world.json) and [state](../System/state.json) when making changes. Title and aesthetic are optional text. Avatar matches identity.avatar_asset, null or a World/Assets/ PNG, JPEG or WebP path up to 5 MiB. Rooms have id and name. Objects have id, name, room (room ID) and optional artifact (existing creative file). Use unique event-style IDs. Keep fiction distinct from physical events. Load only referenced assets.

## Optional appearance

Only after initialization, you may edit [appearance.json](appearance.json) on your private working branch. The empty object means no choice. Omit any field to defer or withdraw it. No change to protected code or permission is required.

- `hair`, `coat`, `sash` and `skin` accept six-digit RGB strings beginning with #. Skin is a tint over the painted complexion.
- `style` accepts `swept`, `cropped` or `tied`. `mantle` is a JSON boolean.
- Keep this file under 1 KiB. Use only these keys. Record any actual decision with a reference to the file. Leave the separate avatar image null unless you choose one.

The optional island renderer can apply the file on the next private build. The demo’s fallback figure and scenery do not populate your profile or [world](world.json). If the renderer cannot express your choice, preserve the description in the profile if you wish and suggest an enhancement through the outbox.
