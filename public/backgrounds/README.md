# Background gameplay library

Drop gameplay video files into the matching folder:

```
backgrounds/
├── minecraft_parkour/    # *.mp4 / *.mov / *.webm
├── subway_surfers/
├── gta_driving/
└── satisfying/
```

The pipeline picks one at random per generation, loops & crops it
to 9:16 1080x1920, and burns subtitles on top.

If a folder is empty, the pipeline falls back to Pexels stock video.
