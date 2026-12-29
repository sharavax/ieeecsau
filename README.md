# IEEE Computer Society, Anurag University SB Chapter: website

**Live site: https://sharavax.github.io/ieeecsau/**

Java full stack: Spring Boot (REST API, security, database) and React (animated pages). It runs as one Java application. The live site is a read-only copy of it on GitHub Pages, because GitHub Pages cannot run Java.

## Update the live site

1. Double-click `start.bat` and make your changes in the admin panel.
2. Double-click `publish.bat`. The changes appear online within a few minutes.

`publish.bat` copies the public lists and their photos to the `gh-pages` branch. It never copies visitors' messages or passwords. The live copy has no admin panel, and its Join page has an email button instead of the message form.

## Run it

1. Double-click `start.bat`. The first run builds the project if needed.
2. When the window says "Started ChapterApplication", open http://localhost:8090

Needs Java 17. Building also needs Maven and Node.js.

**To stop it, press Ctrl+C in that window.** Don't end it from Task Manager: after a forced stop or a power cut, the most recent edits can be missing. Run `publish.bat` after important changes, because the published copy also keeps your content safe online.

## Update content (no code)

Open http://localhost:8090/admin and sign in. You can add, edit and delete members, events and meetings, upload photos, and read messages from the Join page.

- The username is `admin`. The password is printed in the `start.bat` window and changes at every start.
- To set a permanent password, create `backend/config/application.yml` with the lines below. Git ignores this file, so the password stays private.

      app:
        admin:
          password: "choose-a-long-password"

**Events:** the first photo is the cover. "Feature on the home page" shows an event large on the home page; the newest featured one wins. Write winners as `1st place: Team Name` and they also appear on the Winners’ wall. Festival posters in the Gallery are in `frontend/public/greetings`, listed in `frontend/src/chapter.js`.

**New committee each year:** add the new members with the new year, such as 2027-28. The Team page then shows a button for each year, and the old committee stays visible under its own year.

**Light and dark mode:** the site follows each visitor's device until they use the sun/moon button. Colours for both are at the top of `frontend/src/style.css`.

Email, social links and location are in `frontend/src/chapter.js`. Run `build.bat` after changing any code.

## Folders

| Folder | Contents |
| --- | --- |
| `backend/` | Spring Boot: `model` (tables), `repository` (database access), `web` (API), `config` (security, first-run data) |
| `frontend/` | React: `pages`, `components`, `style.css` |
| `backend/data`, `backend/uploads` | The database and photos, kept only on the committee's PC. **Back these up:** they are not in this repository. |

For frontend work, start the backend, then run `npm run dev` in `frontend/` for instant reloads.

## Use MySQL instead of the built-in H2 database

Set these environment variables before starting:

    SPRING_PROFILES_ACTIVE=mysql
    DB_USERNAME=your_user
    DB_PASSWORD=your_password

The `ieee_cs` database is created automatically. It starts with only the 2026-27 team; existing H2 records are not copied.

## Hosting the full Java app online

Only needed if the admin panel and message form should work online. Use a host that runs Java 17 with HTTPS and keeps files on disk between restarts.

- Set a permanent admin password through the `ADMIN_PASSWORD` environment variable.
- If the host puts a proxy in front of the app, set `SERVER_FORWARD_HEADERS_STRATEGY=native`, or the limits on sign-ins and messages will treat all visitors as one.
