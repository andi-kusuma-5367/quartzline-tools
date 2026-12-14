# Coastshift Bluewater offline upgrade

Build a new standalone HTML game from the original Bluewater release with Python 3.9 or later. The input game, screenshots and generated files are not part of this repository.

```sh
python3 coastshift/upgrade.py "/path/to/Coastshift-Bluewater (1).html" /tmp/Coastshift-Bluewater-Enhanced.html
node --test coastshift/navigation.test.cjs
```

The builder checks the original edition before applying the changes. It refuses to modify the input path or apply the upgrade twice. The output includes the existing engine, assets and licenses. It uses the same browser storage key as the original. Browsers may isolate local storage by file path.

Open the output directly in a recent browser with hardware acceleration and WebGL. No server, network assets or separate files are needed.

- **Street drive (D)** starts in the saved car with the chase camera. The North Key route uses the existing navigation system and yields to an active job. Drive with WASD or the arrow keys. Press M for the map, C to cycle views, K for the cockpit and E to get out when stopped.
- **Free mode (F)** starts on foot. Use E to enter a nearby shop. **Activities** groups the other existing starts, including fishing, the waterfront and flights.
- **Skies (I)** previews time and weather on the title screen or in Free mode. Use Apply & save to keep the preview or Escape to discard it. Overcast is dry, After rain leaves damp pavement, and Rain adds falling drops. Cinematic controls the WebGL 2 post-processing pass. Turn it off for a lighter rendering path.

The rendering source is split into the sky, sea, ground, lighting and camera passes. The same reflection target is used for the road or water, never both at once. The light graphics path approximates wet-road reflections using visible scene depth. The navigation tests use Node’s built-in test runner and do not need the input game.
