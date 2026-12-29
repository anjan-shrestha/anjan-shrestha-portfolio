# Project screenshots

Drop your real screenshots here, one folder per project. The folder name must match the project's **id** in `content/site.json` (the editor at `/admin` shows it, and you can set it there).

```
public/projects/
  bank-process-automation/
    thumbnail.png      <- the card image (also accepts cover.*)
    01-dashboard.png   <- the gallery, in name order
    02-details.png
  broker-360/
    thumbnail.png
    dashboard.png
```

- Formats: png, jpg, webp, avif, gif, svg.
- Name files in the order you want them shown (`01-`, `02-`). The file name becomes the caption: `login-page.png` is shown as "Login page".
- A project with no folder shows its labelled illustration instead. Nothing is generated or faked.
- Only publish screenshots you are allowed to show. Hide customer data, and leave out login pages of real banks.

## Adding a project

1. Run `npm run dev`, open `/admin/`, go to **Projects**, press **Add project**.
2. Fill in name, category, summary, role, stack, key features and links.
3. Create `public/projects/<that id>/` and add the images above. No component needs to change.

Categories become the filter buttons. Suggested: Web Applications, Enterprise Applications, Banking Systems, AI Projects, Personal Projects.
