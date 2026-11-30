# Card Studio

A local deck workshop for creating a custom 54-card set: the standard 52 cards plus two jokers.

## Start the app

Install [Node.js](https://nodejs.org/) if it is not already installed. From this folder, run:

```sh
npm start
```

Then open [http://localhost:4173](http://localhost:4173). Keep the terminal window open while using the app. Decks are saved automatically as separate JSON files in the `decks` folder.

## Included

- 54 editable card slots across four suits and two jokers
- A title, subtitle, eight short story lines, and artwork for each card
- A deck color and customizable title, subtitle, and story fonts, colors, sizes, spacing, and alignment
- Dark mode, card search, started/empty filters, and deck progress
- High-resolution PNG export for the open card
- One shared back image and a subtle front watermark with adjustable opacity; save either image from Deck style
- A sidebar library for switching between saved decks
- **Save as** to create a new deck from the one you are editing
- Import JSON to add an existing deck to the library

Uploaded artwork is resized and embedded in each deck's JSON file, including card images and the shared back image.

To set the shared back or a subtle front watermark, open **Deck style** and upload either image. Both are saved with the deck. To save an individual card image, open it and choose **Save image** for a 300 dpi PNG.
