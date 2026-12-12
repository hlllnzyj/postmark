# Private postcards

The City Index and Letter pages work as static files on both hosts. Neither page publishes postcards or sends visitor input to a server.

- **Dear Postmark** lets readers choose a gallery photograph, preview a note, rewrite it or discard the draft.
- **From Wherever You Are** lets readers select a local photograph, edit the postmark and download a PNG from the preview.
- **The Postbox** and **The Mailbox** remain visible as future possibilities. The gallery mailing animation only closes the photo viewer.

Publish the HTML, CSS, JavaScript and images. No PHP or Postbox configuration is required. If a previous version was deployed, remove the old correspondence.php and letters.php endpoints and postbox.json from those hosts. Updating static files alone does not disable old endpoints. Existing private server data is separate from this project.
