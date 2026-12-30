# Working on the code

You need Node.js 22 or newer. Stop the full Docker setup first (`docker compose down`), because it uses the same ports.

## With Docker for the databases

```
npm run setup
npm test
npm run dev
```

`npm run setup` installs packages, starts PostgreSQL and Redis, and loads the sample orders. Running it again resets the orders. Notifications appear on the Notifications page, and in the `npm run dev` terminal, marked `worker`.

After pulling a change to the database schema, run `npm run db:migrate -w server`. It keeps your orders.

## Without Docker (Windows)

Redis for Windows is called Memurai. Unpack it once, with no installer or admin rights. Downloading it accepts its licence, which is for development only.

```
winget download --id Memurai.MemuraiDeveloper --exact --download-directory "$HOME\.papertrail\download"
```

```
msiexec /a (Get-Item "$HOME\.papertrail\download\*.msi").FullName /qn TARGETDIR="$HOME\.papertrail\memurai"
```

Run `npm install` once. Then keep each of these open in its own terminal:

```
npm run db:local
```

```
npm run redis:local
```

In a third terminal:

```
npm run setup:local
npm test
npm run dev
```

Both keep their files in `.papertrail` in your home folder.
