# @solarluminea/dead-links

Fast zero-dependency CLI to find broken links in Markdown files.

## Install

```bash
npm install -g @solarluminea/dead-links
```

## Usage

```bash
# Check all .md files in current directory
dead-links .

# Check single file
dead-links README.md
```

**Output:**
```
Checking 42 unique links across 8 file(s)...

✗ 2 broken link(s):

  [404] https://example.com/old-page
    → docs/setup.md
  [timeout] https://slow-server.io
    → README.md
```

## Use in CI (GitHub Actions)

```yaml
- name: Check for broken links
  run: npx @solarluminea/dead-links ./docs
```

Exits `1` if broken links found — blocks merges with dead links automatically.

## License

MIT
