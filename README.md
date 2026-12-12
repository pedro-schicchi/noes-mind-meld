# Noe's Mind Meld

A visual aid for an in-person party game, shown on a TV or computer. Two teams take turns. One player gives a spoken clue, and their team guesses where a hidden target sits on a spectrum dial (for example, *Cold ↔ Hot*).

Plain HTML, CSS and JavaScript. No build step, no server, no install.

## Run it

Double-click **`index.html`**. It opens in your browser and works offline. Offline, the Fredoka font falls back to a system font.

For a TV, open the page in full screen (`F11`). The layout is designed for 1920×1080 and also works on laptops and phones.

## How a turn works

| Step | Who | What happens |
|---|---|---|
| 🔄 New card | team | Optional. Redraw the spectrum card once per turn. |
| 1 · Spin | anyone | The host cranks the wheel and the target lands somewhere under the cover. |
| 2 · Peek / Hide | clue-giver only | Everyone else looks away. Peek opens the cover; Hide closes it. |
| (out loud) | clue-giver | Says a clue that sits somewhere on the spectrum. |
| (drag) | team | Drag the red pointer by mouse or touch, or move it with the arrow keys. |
| 3 · Lock + Left/Right | opponent | Bonus mode only. The opponent guesses whether the target is left or right of the pointer. |
| Reveal | anyone | The cover opens and the round is scored. |
| Next turn | anyone | Play passes to the other team. |

Only the next valid button is enabled, and it is highlighted in yellow.

**Scoring:** center band (red) = 4 pts, the bands next to it (blue) = 3, the outer bands (green) = 2, outside = 0.
In bonus mode, the opponent gets +1 if their left/right guess is right and the team scored less than 4.
The first team to **10** wins. If both teams pass 10 in the same round, the higher score wins. If the scores are equal, the team that just played wins.

### Keyboard shortcuts (handy with a wireless keyboard)

| Key | Action |
|---|---|
| `Space` | Next step (Spin → Peek → Hide → Lock/Reveal → Next turn) |
| `←` `→` | Move the pointer 1° (hold `Shift` for 5°). In the bonus step, they pick Left/Right. |
| `L` / `R` | Pick Left / Right in the bonus step |
| `N` | New card |
| `M` | Mute / unmute sounds |

## Files

```
index.html          page structure: setup, game and win screens, and the dial SVG
styles.css          all styling, animations, responsive and reduced-motion rules
game.js             game logic, in numbered sections:
                      config · state · DOM · dial drawing · animation · sound ·
                      character · scoring · game flow · rendering · input
spectrums.js        the spectrum cards
assets/character.svg  the host character
```

Useful settings at the top of `game.js`:

- `WIN_SCORE`: points needed to win (default 10)
- `BAND_DEG`: width of one scoring band in degrees (default 7°, so the whole target is 35°). Bigger is easier.
- `DURATION`: animation lengths in milliseconds

## Add spectrum cards

Open `spectrums.js` and add a line inside the list:

```js
["Bad gift", "Great gift"],
```

- The first text is the **left** end and the second is the **right** end.
- Keep each end short (1–4 words) so it stays readable from across the room.
- Every line ends with a comma, except that a comma after the last line is optional.
- Cards don't repeat within a session. The deck is reshuffled only after every card has been used.

The file sets a plain global variable (`var SPECTRUMS = [...]`) rather than using `export`. That is on purpose: browsers block JavaScript modules on pages opened straight from disk (`file://`).

## Swap the character

The character lives in **`assets/character.svg`** and is loaded twice: next to the dial and on the win screen.

Each team has its own character:

| Team | File | Where it stands |
|---|---|---|
| Team 1 (Watermelons) | `assets/character.svg`: game copy of `assets/girlfriend-character.svg` | left of the dial |
| Team 2 (Cats) | `assets/placeholder-character.svg`: the orange blob | right of the dial |

The character of the team whose turn it is stands bright and animates while the wheel spins. The other one is dimmed. After the reveal, the playing team's character is happy on 4 and sad on 0, and the rival reacts the opposite way (and cheers if it wins the bonus point). The winner shows on the win screen.

`assets/character.svg` is built from `girlfriend-character.svg` (left untouched) plus a small listener script and a few rules. Moods map to her `data-expression` (`neutral` / `happy` / `sad`), and while spinning she switches to the arms-up pose and pumps her arms. If you change `girlfriend-character.svg`, the copy has to be rebuilt. To change which file a team uses, edit the `data="..."` of the `<object>` tags in `index.html` (ids ending in `-0` are team 1, `-1` are team 2).

### Option A: a single picture (simplest)

Replace `assets/character.svg` with any SVG of your own and keep the same file name. If you have a PNG, change both `data="assets/character.svg"` attributes in `index.html` to `<img src="assets/your-file.png">`.

The page then animates the **whole image**: it wobbles while spinning, hops on 4 points and droops on 0. The arm and face won't move on their own.

### Option B: animated parts (arm cranks, face changes)

Draw your character in a vector tool (Figma, Inkscape, Illustrator, Affinity), export it as SVG, then make sure it contains these **separate groups with these ids**:

| id | What it is | How it's animated |
|---|---|---|
| `arm` | The arm that turns the crank (shoulder to hand) | Rocks back and forth around the shoulder while spinning, waves when happy, hangs when sad |
| `crank-wheel` | The wheel or handle being turned | Spins around its hub while spinning |
| `face-neutral` | Default face | Visible normally |
| `face-happy` | Happy face | Shown after a 4-point bullseye |
| `face-sad` | Sad face | Shown after a 0-point miss |

`body` and `face` (the wrapper for the three faces) are recommended for tidiness, but the animations don't use them.

Then copy two blocks from the placeholder file into yours:

1. **The `<style>` block** at the top. Update the two pivot points to match your drawing, in your SVG's `viewBox` units:
   ```css
   #arm         { transform-origin: 86px 236px; }  /* the shoulder */
   #crank-wheel { transform-origin: 30px 200px; }  /* the wheel's hub */
   ```
2. **The `<script>` block** at the bottom. It listens for mood messages from the game (`idle`, `cranking`, `happy`, `sad`) and puts that word as a class on the `<svg>` element. The `<style>` rules react to those classes, so you can add your own, for example `.happy #tail { ... }`.

Tips:
- In Inkscape, set ids with *Object → Object Properties*. In Figma, the layer name becomes the id when you export with "Include id attribute" checked.
- The character should face **left**, toward the dial. Leave the crank on the left side.
- The game uses messages (not direct access) on purpose, so the animation still works when the page is opened from `file://`.

## Accessibility & comfort

- If the device has *reduce motion* turned on, spins, cover swings, confetti and bounces are skipped or made instant.
- The pointer is a keyboard-focusable slider with readable values.
- Sounds are generated in the browser (no audio files). Mute them with the 🔊 button or `M`.

## Browser support

Recent versions of Chrome, Edge, Firefox and Safari. No internet needed, except for the web font.
