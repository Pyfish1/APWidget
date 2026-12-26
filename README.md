<div align="center">
  <h1>APWidget</h1>
  <p><strong>A desktop widget that shows your next APU classes, with the time and room for each one.</strong></p>
  <p>
    <a href="#features">Features</a>
    &nbsp;|&nbsp;
    <a href="#install-it-on-windows">Install</a>
    &nbsp;|&nbsp;
    <a href="#settings">Settings</a>
    &nbsp;|&nbsp;
    <a href="#development">Development</a>
  </p>
  <p>
    <a href="https://github.com/everettjf/scriptwidget"><img alt="ScriptWidget" src="https://img.shields.io/badge/ScriptWidget-black?style=for-the-badge"></a>
    <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-black?style=for-the-badge&logo=javascript&logoColor=white">
  </p>
  <p>
    <img width="329" src="docs/dark.png" alt="The dark theme">
    <img width="329" src="docs/light.png" alt="The light theme">
    <br>
    <img width="329" src="docs/black.png" alt="The black theme">
    <img width="329" src="docs/pink.png" alt="The pink theme, with lilies in the background">
  </p>
</div>

## Features

- Shows today's classes, then moves on to your next day with classes
- Highlights the next class and dims the ones that are over
- Filters by intake and group
- Works offline with the last timetable it downloaded
- Four themes: `dark`, `light`, `black` and `pink`

The timetable comes from [APWidget-Backend](https://github.com/Pyfish1/APWidget-Backend).

## Install it on Windows

You need Windows 11 and [ScriptWidget](https://apps.microsoft.com/detail/9MVR97B9C938).

1. Create a project called `APWidget` in ScriptWidget.
2. Download this repo and run `copy.bat` in its folder.
3. Add the widget to your desktop in the medium size.

## Settings

Type your settings into the widget's parameter:

```
intake=UCDF2503ICT(SE); group=G1; theme=pink
```

| Setting | Value |
| --- | --- |
| `intake` | Your intake code |
| `group` | Your group, such as `G1`. Use `group=` to show every group |
| `theme` | `dark`, `light`, `black` or `pink` |

The defaults are in `DEFAULT_SETTINGS` at the top of `main.jsx`. Theme colours are in `THEMES`, just below it.

## Development

The timetable logic is in `schedule.js`, and the layout and themes are in `main.jsx`. Run `copy.bat` after a change to update the app.

You need Node.js to run the tests:

```sh
node test.mjs
```

To see what the widget would show at a certain time:

```sh
node try.mjs 2026-12-18T09:00:00+08:00
```
