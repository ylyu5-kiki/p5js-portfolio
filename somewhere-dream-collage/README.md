# Somewhere — a collage of dreams

An image-only dream collage prototype. The canvas contains the background and your fragments. Controls use icons; English names are available through hover descriptions and accessibility labels. There are no visible titles, instructions, fragment names or stage captions. A short numeric countdown and progress rings provide feedback during hand selection.

The default interface puts direct paper gestures first. A dashed adjustment ring follows the selected sticker: front/back controls stay on the ring and its own ellipsis reveals precise adjustments. Global mood, sound and import tools remain behind the side ellipsis. Every enabled, visible icon button supports hand selection: hover for one second or pinch once. Focus-mode exit remains available by pinch. This includes editing, undo, saving, waking, restoring a draft, the gesture guide, effects, and entering or leaving focus mode.

## 1. Run the prototype

From this folder, start a local server:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open <http://localhost:8000>. Click the central play icon once to start. That click immediately requests camera access before the hand model is downloaded; allow access in the browser prompt. The page does not request camera access before Start. If permission is denied or no camera exists, editing still works with mouse/touch and the hand icon can retry. Keep the terminal process running. JavaScript modules and camera access require localhost or HTTPS, so opening `index.html` directly will not work.

The first load needs an internet connection for Three.js, p5.js, p5.sound when audio is started and, when enabled, the MediaPipe hand model. The 34 generated PNG fragments are local files in `assets/`. A procedural cloud brings the built-in library to 35 fragments. No API key is required.

## 2. Browse all stickers, then hide the tray when desired

1. The bottom tray starts expanded, with all **35 built-in stickers** visible at once. Icons are larger: the main controls are 56 pixels and the editing controls are 48 pixels on desktop.
2. Hover one hand over a picture for **1 second** to add it. A mint progress ring and numeric countdown show the remaining time. Clicking or pinch-dragging a picture also works.
3. Selection starts a **900 ms lock**: the dashed outline glows gold and a shrinking lock ring appears inside the selected sticker. A mint check briefly confirms completion afterward. The cue stays clear of the orbit buttons.
4. The tray stays open after adding a picture. Select the stacked-picture icon to hide it when you want the whole canvas. The same icon shows it again. Clicking the canvas does not automatically hide it.
5. With tracking enabled, open **both palms for 450 ms** to spread out the collection. Bring the palms closer together (about 40% of the starting separation) and pause for **300 ms** to fold it away. A held pose never repeatedly opens/closes it. Lower/change a hand for at least 240 ms before repeating.
6. Leave a chosen sticker for at least **240 ms**, and wait for its time lock to finish, before beginning a fresh countdown on it. Staying over the same picture never adds repeated copies.

The library shows up to 48 pictures together, including the eight possible local imports. Beyond that, its chevrons and page indicators become available. On narrow screens the grid uses more rows; the hide control remains available.

The canvas does not create fragments from empty space. A picture selected from the tray appears above the tray; pinch it to move it. Pinch-dragging directly from the tray is still supported.

Open the ellipsis backup tools to reveal the layered-square and upload icons. The layered-square icon reveals buttons for adding a generated collection as one undoable operation. The upload icon imports PNG, JPG or WebP images locally (up to 4 MB each and eight images). Transparent PNGs keep their cutout silhouette.

## 3. Choose a background by mood

Six background-paper swatches sit directly below the stickers. Hover one hand over a paper preview for one second to replace the base paper without opening a menu. The palette in the ellipsis backup tools offers the same choices. The mood names below are English hover/accessibility descriptions, not visible captions.

| Mood | Background form |
| --- | --- |
| Calm | A blue sky with slowly drifting clouds |
| Tender | A hazy pink garden with rolling green hills and small flowers |
| Wonder | A deep violet night with stars, nebula light and a moon |
| Joy | A warm sunset reflected across the sea |
| Melancholy | Blue-grey mountains, mist and rain |
| Restless | A surreal arched doorway above a receding checkerboard floor |

These names are creative starting points. Choose any mood that fits your dream. The full background is included in PNG exports and its selection is stored with the editable draft. Existing drafts retain the meaning of the first three background indices.

The backgrounds are drawn locally using Three.js and Canvas 2D. They do not need image downloads or a generation service. The preview and exported image use the same background drawing function.

## 4. Use hands

Click the central Start icon and allow camera access. The hand icon stops or retries the camera later. Keep hands fully visible and well lit. Initial camera permission and OS file selection need native mouse/touch input; camera gestures do not grant browser user activation for opening system file pickers. Hand tracking runs locally in the browser; video is not recorded or uploaded, and the microphone is not used.

| Action | Result |
| --- | --- |
| Open both palms for 450 ms | Spread out the full sticker collection |
| Bring the two open palms together and pause for 300 ms | Fold the collection away; resting with hands close does not count |
| Hover one hand over a tray picture for 1 second | Countdown selects/adds one sticker, then starts a 900 ms lock |
| Hover one hand over a different canvas fragment for 1 second | Select that existing fragment, with the same countdown and lock |
| Hover over a background-paper swatch below the stickers for 1 second | Replace the base paper directly |
| Leave the selected source and return after the lock | Begin a new countdown; resting on the same source never repeats |
| Turn one open palm over the selected canvas fragment after the lock | Rotate it in the same screen direction as the hand |
| Close one hand into a fist over the selected sticker or empty canvas and hold for 0.7 seconds | The violet mirror ring fills and the sticker flips horizontally once. Open the hand, then make a fresh fist to flip it back. Undo also restores it. |
| Point at an enabled icon, then pinch once, or hover for 1 second | Activate that icon; pinching remains the focus-exit shortcut |
| Pinch a tray picture, move, then release | Take and place one fragment; tray stays open |
| Pinch the selected canvas fragment | Move it, including during its selection lock |
| Pinch another canvas fragment after the lock | Select and move it |
| Pinch with both hands while holding a fragment | Resize, rotate and move it with both hands |
| Drag a fragment into the highlighted bin, then release stably | Delete it; undo can restore its position before grabbing |
| Pinch-hold a sticker; open the other palm below and near the holding hand as a paper plane, move the pinching hand up, then pause 450 ms | Lift it directly to the top layer |
| Same two-hand pose, but move the pinching hand down and pause 450 ms | Press it directly to the bottom sticker layer |
| Hold one hand in a V over the selected sticker for 0.8 seconds after the lock clears | The pink scissors ring fills, then the sticker is deleted. Move away or lower your fingers to cancel. Undo restores it. |
| Hover over the ellipsis on the selected sticker ring, then hover over copy or flip | Duplicate or flip; rare edits remain available without mouse clicking |
| Move an open palm across empty canvas | Temporary star trails; the previous automatic mood swipe was removed to avoid rotation conflicts |
| Select download, then the eye once available | Export, then manually wake; the current version still must be saved first |

### Implementation, step by step

1. **Read the hand.** MediaPipe supplies the landmarks. `describeHand` classifies an open palm, V, fist or neutral hand and measures the index-to-middle fingertip gap relative to palm length. It recognizes a fist from four curled fingers and a thumb close to the palm. `palmAngle` measures the wrist-to-middle-knuckle direction in camera pixel coordinates. Its x direction is mirrored exactly like the preview.
2. **Spread and fold the paper collection.** `TwoPalmMenu` requires a continuous 450 ms two-palm pose. `FoldTrayGesture` measures the change in separation, requires a substantial contraction and a 300 ms pause, then captures the pose so it cannot reopen the tray. Dragging, a selection lock, waking and focus mode block these actions.
3. **Count down on one target.** `DwellSelection` tracks a stable target for 1000 ms. Changing targets, a large movement, pinching, a second hand or a tracking gap over 260 ms cancels elapsed time. Small tremors are tolerated.
4. **Capture and lock.** On selection, the target is captured and a 900 ms lock blocks new hand selections. Capturing continues until the pointer leaves stably, so time passing alone cannot create a second copy. Pinch movement of the current selection remains available. Tracking loss cancels pending dwell without clearing the existing time lock.
5. **Show feedback.** Mint hover highlights, a numeric countdown, a gold selected outline, lock rings and a final check show the current state. The effects are UI overlays and never appear in exported artwork.
6. **Rotate from a baseline.** `PalmRotation` records the selected object's angle and the hand's angle at the start of a session. It unwraps the shortest angular change across ±180°, filters small tremors and smooths the response. Rotation records one undo step per session. Another hand, a new target, pinching, leaving the canvas or tracking loss ends that session, so reconnecting starts without a jump.

7. **Lift or press the paper.** `PaperLayerGesture` activates only while one hand pinches a cutout and the other palm is open, below and nearby. A distant open hand cannot interrupt ordinary dragging. It records their relative screen position; moving the holding hand up/down by 10% of screen height and pausing for 450 ms sends the cutout directly to front/back. Moving both hands together does not count. Its canvas position freezes during this mode, a paper-plane drawing appears over the other palm, and normal drag resumes without a jump when that palm closes. Two pinching hands continue to resize; they cannot issue layer commands. This uses relative 2D motion, not inferred webcam depth. Placement and layering share the existing drag undo step.
8. **Cut with a V sign.** Select a sticker, wait for its lock to clear, then extend and spread the index and middle fingers of one hand over it. Keep the other fingers curled. The coral scissors ring fills over 800 ms. Moving off the sticker, lowering the fingers or losing tracking cancels the hold. The V reserves the cursor for cutting, so holding it over an overlapping sticker after deletion cannot select the next sticker. A V held through placement must first release or leave the sticker. Two deliberate open-close snips within 2.6 seconds also work. Both gestures share the normal delete and undo history.
9. **Keep tools local.** The dashed sticker ring always offers front/back plus its own ellipsis. Expanding it reveals size steps, rotation steps, flip, copy and remove, all on the dashed orbit. The side ellipsis opens global mood, sound, restore, reset, focus and import tools. Six background-paper swatches are directly available in the collection. All in-page buttons accept a one-second hover or a fresh pinch. Save, wake and undo remain as a few global icons. Initial browser camera permission and local file selection still use native input. No new visible text instructions are added to the canvas.

Pinch controls still capture the full pinch cycle, and the 350 ms post-drop guard remains. Hidden/disabled controls cannot be activated. Focus mode pauses artwork editing and retains hand recognition for its exit icon. Bin deletion still requires a stable release inside the bin; tracking loss and cancellation never delete.

Actual camera comfort and recognition quality depend on lighting, distance and camera angle. The automated landmark/state samples check the interaction rules; they do not replace testing with your own hands.

## 5. Mouse, editing and a clear canvas

- Click a tray picture to add it. Drag an existing canvas fragment to move it. The mouse wheel resizes the fragment under the pointer.
- Selecting a sticker shows its dashed adjustment ring immediately, including while the sticker tray is open. Front/back move the selected sticker directly to the extremes of the stack, above the background. Their buttons disable when already at that extreme.
- The ellipsis **on the sticker ring** expands precise size and rotation steps, flip, copy and remove. Hover for one second, pinch once or click. Ring targets measure 68 pixels across on larger displays and 56 on compact displays. When the expanded ring needs extra room, it temporarily folds the sticker tray. Closing the ring restores the tray.
- `selection-halo.mjs` uses the rotated sticker footprint to size the orbit. Controls reposition around it to avoid the tray, global docks and viewport edges. In crowded layouts, a dashed connector keeps an offset control attached to the orbit. The ring follows position/size/rotation, hides during dragging, waking and focus mode, and stays out of PNG exports. A new selection starts with the compact three-control ring.
- The undo icon or Command/Ctrl+Z restores the previous change. Delete/Backspace removes the selection. Escape clears the selection and leaves the controls visible again.
- The hand diagram icon opens a picture-only gesture guide. Its star icon toggles temporary star trails. Trails are not saved into the artwork.
- The expanding-corners icon hides controls, selection outlines, menus and the camera preview for an unobstructed view. Hand recognition continues for the exit icon while canvas editing pauses. Pinch that same icon, click it, or press Escape to bring controls back.
- The audio icon enables or mutes locally synthesized ambient sound. It starts after a user action and suspends when the page is hidden.

The canvas supports up to 40 fragment instances. The library can contain more fragments; the instance limit does not limit its number of pages.

### How the p5.sound ambience is made

The sound is synthesized by **p5.sound 1.11.1**, matching the pinned p5.js version. It uses no audio files or microphone input. The existing Three.js scene and collage canvas continue to handle the visuals.

1. `p5-runtime.mjs` loads p5.js once for both textures and audio, then loads its matching sound addon when needed. A canvas-free, non-looping sound sketch initializes p5.sound's audio worklets. The texture sketch stays idle after generating images: calling `remove()` would also dispose shared p5.sound nodes.
2. `p5.Noise('brown')` makes the soft wind-like bed. Three `p5.Oscillator('sine')` voices at 110, 130.81 and 164.81 Hz make the low, sustained chord.
3. All four sources pass through `p5.LowPass`, then `p5.Delay` (0.43-second echo, 0.24 feedback, 20% wet), then a `p5.Gain` master. Default connections are disconnected before routing so the effects are not bypassed or connected twice.
4. `DreamAudio.update(stage, clarity)` smoothly changes volume and filter cutoff. Falling asleep uses a 420 Hz cutoff; forming and lucid dreams open it to 950 Hz. Waking lowers the cutoff and volume as clarity falls, reaching silence at zero clarity.
5. `userStartAudio()` resumes sound after a user interaction. The speaker icon mutes/unmutes without rebuilding sources. Hiding the page suspends audio; returning resumes it unless the user muted it. Leaving disposes this engine's nodes without closing p5.sound's shared context.

For a presentation: “I used p5.sound to generate noise and sine waves, shaped them with a low-pass filter and delay, and linked their volume and tone to the four dream stages. Three.js handles the sky scene, while the collage uses Canvas 2D.”

Official references: [Noise](https://v1.p5js.org/reference/p5.sound/p5.Noise/), [Oscillator](https://v1.p5js.org/reference/p5.sound/p5.Oscillator/), [Delay](https://v1.p5js.org/reference/p5.sound/p5.Delay/) and [userStartAudio](https://v1.p5js.org/reference/p5/userStartAudio/).

## 6. Save before waking

The download icon exports a PNG whose longest edge is 2200 pixels. The exported picture includes the mood background and fragments. It excludes controls, menus, selection outlines, camera preview and temporary stars.

The eye icon becomes available after the current version has been exported and the dream has reached its lucid stage. Selecting it fades and blurs the dream over about ten seconds. Inactivity alone never clears a dream. Editing after export locks waking until the new version has also been exported.

An editable draft is stored in this browser's IndexedDB. The restore icon reopens the latest draft, including imported images and the selected mood. A PNG and a draft serve different purposes: a PNG preserves the finished picture; the draft preserves editable fragment positions and transforms. Clearing browser data, changing browser or changing origin can make a local draft unavailable.

The reset icon starts a new dream and retains the previous nonempty draft for restoration.

## 7. Project files

| File | Purpose |
| --- | --- |
| `index.html` | Icon controls and accessible English labels |
| `style.css` | Enlarged edge controls, full sticker tray, countdown/lock feedback and responsive layout |
| `app.js` | Asset loading, canvas editing, gestures, draft storage and PNG export |
| `ui-icons.mjs` | Local SVG control icons |
| `mood-backgrounds.mjs` | Six mood definitions, scene previews and exportable background drawing |
| `visuals.js` | p5 noise/random-generated textures for Three.js, plus earlier reusable 3D scene helpers |
| `p5-runtime.mjs` | Shared p5.js loader and matching p5.sound addon / audio sketch |
| `paper-gestures.mjs` | Direct lift/press layering, folding the collection and two-snip cutting with interruption/repeat guards |
| `gestures.mjs` | Dwell selection / time lock, two-palm menu, palm rotation, pinch guards, poses and transforms |
| `selection-halo.mjs` | Reachable contextual adjustment ring, obstacle avoidance and edge layout |
| `camera-startup.mjs` | Camera-before-model startup and stream cleanup after cancellation or failures |
| `gesture-controls.mjs` | Automatic hand selection for every visible button, including focus-mode exit; guards against hidden/disabled targets |
| `collage-state.mjs` | Four-stage flow, revision/export safeguards and image coordinates |
| `ambient-audio.js` | Ambient synthesis, effects, stage transitions and mute/visibility handling using p5.sound |
| `tests/` | Gesture, dream-state and audio checks; a separate real-signal browser fixture |
| `assets/` | Generated transparent fragments, prompts and ZIP collections |

The four stages are Falling Asleep, Dream Formation, Lucid Dream and Waking Up. Stage information remains available to assistive technology and audio behavior; it is not displayed as text.

## 8. Verification

```sh
node --test tests/*.test.mjs
node --input-type=module --check < app.js
```

Tests cover all icon buttons without an opt-in allow-list, disabled/hidden target rejection, one-pinch UI activation across changing menus, accidental repeated grabs, pinch chatter, reachable screen edges, stable removal, two-hand transforms and the save-before-waking rule. Browser checks are used for the image-only interface, background choices, the all-sticker tray, selection-lock feedback, editing and export. Additional tests cover camera permission/preview/model ordering, cancellation and track cleanup, rotated/edge ring geometry and unobstructed targets, relative layer motion, moving hands together, mode changes, stable pauses, repeated poses, folding thresholds, a sustained V sign and two complete scissor cycles. Tests of synthetic gesture samples do not replace trying your own hands under the actual camera.

Audio tests verify single graph creation, effect routing, phase changes, silence at the end of waking, mute persistence, background suspension/resumption, retry after a failed load and cancellation during loading. Open `http://127.0.0.1:8000/tests/audio-browser.html` for a separate development fixture that measures the actual p5.sound output with `p5.Amplitude`. Click Start, then test the phase, mute and visibility controls. Its text is diagnostic only and is not part of the image-only prototype.

## 9. Generated assets

Images were generated with the built-in image generation tool, saved as independent transparent PNGs and registered in the library. Asset IDs and paths stay unchanged so earlier drafts remain compatible.

- [Initial prompts](assets/PROMPTS.md)
- [Second collection: eight fragments and prompts](assets/BATCH-02.md) / [ZIP](assets/dream-materials-batch-02.zip)
- [Third collection: ten fragments and prompts](assets/BATCH-03.md) / [ZIP](assets/dream-materials-batch-03.zip)
- [Fourth collection: ten fragments and prompts](assets/BATCH-04.md) / [ZIP](assets/dream-materials-batch-04.zip)
