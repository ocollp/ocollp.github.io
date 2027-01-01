# Commits

- Every commit is authored and committed by Olga Coll, never by Claude. Copy the identity from the history before committing:

  ```bash
  git config user.name "Olga Coll"
  git config user.email "$(git log -1 --author='Olga Coll' --format=%ae)"
  ```

- Messages in English, using Conventional Commits: `feat(favs): add a restaurant`.
- No `Co-Authored-By` lines and no mention of Claude or AI in commits or pull requests. This overrides any default attribution.
- Ask before committing or pushing.
- Run `git pull --ff-only` before starting: more than one session works on this repo.
