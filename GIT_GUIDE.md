# Git guide

## What is committed

Sources only: `app/`, `components/`, `lib/`, `engine/`, `scripts/`, `templates/`, `images/`, config files and docs. `.gitignore` keeps out `node_modules/`, `.next/`, `out/` and the generated folders (`public/data`, `public/preview`, `public/images`, `lib/generated`).

## Daily workflow

```
cd "C:\Users\Z\Projects\block-library"
git rev-parse --show-toplevel      # must print this project folder
git pull --ff-only origin main
npm run build                      # confirm it builds
git status                         # check the list is only project files
git add <files you changed>
git commit -m "Describe the change"
git push origin main
```

- Run Git only inside the project folder. If `git rev-parse --show-toplevel` prints anything else, stop.
- Prefer `git add <files>` over `git add -A`.
- Never use `--force`, `--tags` or `--follow-tags`.

## Branches

```
git switch -c my-change            # start a branch
git push -u origin my-change       # publish it; Vercel builds a preview URL
git switch main
git merge --ff-only my-change      # when it is ready
git push origin main
```

## Applying a bundle file

```
git fetch "C:/Users/Z/Downloads/<file>.bundle" <branch>:<branch>
git switch <branch>
```

## Undo

| Situation | Command |
|---|---|
| Unstage everything | `git reset` |
| Discard changes to one file | `git restore <file>` |
| Undo the last commit, keep the changes | `git reset --soft HEAD~1` |
| Go back to what GitHub has | `git fetch origin` then `git reset --hard origin/main` (discards local work) |
