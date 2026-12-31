# PhrasePath

![Engine](https://img.shields.io/badge/JavaScript-Browser-126459) · [Run from a terminal](#run-from-a-terminal) · [Animated walkthrough](#local-walkthrough)

Train a part-of-speech tagger on short examples and inspect how neighboring words change the best sequence.

![PhrasePath showing the five-word Viterbi path for “we can book the seats” with book tagged as a verb and a log score of −9.11.](./preview.png)

**[Download app ZIP](https://github.com/bini804/PhrasePath/archive/refs/heads/main.zip)** · [Full-size preview](./preview.png) · [Tests](./test.cjs)

Extract the ZIP and open `index.html` in a modern browser. The sample runs immediately offline. Choose **Export JSON** to save the results.

## Try it

1. In `we can book the seats`, choose **book**. The model tags it V (verb). Select the N cell in the same column to inspect the alternative.
2. Replace the sentence with `a book fell` and choose **Train and tag**. Now the path is DET → N → V, with *book* functioning as a noun.
3. Try `a violin fell`. The unknown counter increases to one. Try different smoothing values and inspect the emission probabilities.

## How the model works

Write one sentence per line as whitespace-separated word/TAG pairs. Words are lowercased and tags uppercased. Use up to 12 tags of 1–6 letters. The sample uses DET for determiner, N for noun, V for verb, AUX for auxiliary and PRON for pronoun.

A first-order hidden Markov model counts tag transitions, sentence boundaries and emissions. Additive smoothing reserves one shared bucket for unseen words. Viterbi decoding keeps the best log probability and predecessor per tag at each word. Backtracking starts after adding the end transition. Each table cell is a prefix score. The highlighted path can pass through a cell that is locally weaker.

For n words and k tags, decoding costs O(n k²) time and O(n k) space. The log score is a joint sequence score, not a confidence percentage. The tiny teaching corpus limits accuracy. Punctuation stays attached unless you separate it yourself. Training input is capped at 30,000 characters and queries at 60 words or 1,500 characters, whichever comes first.

## Test and extend

Run `node --test test.cjs` in this folder with Node.js 20 or newer. No packages are required. The eight tests exercise [engine.js](./engine.js) independently of the interface. See [app.js](./app.js) for rendering and interaction and [style.css](./style.css) for the responsive layout.

## Local walkthrough

![Animated walkthrough of PhrasePath showing word tags with synthetic data](./tour.gif)

[Open the second screenshot](./example.png)

### Run from a terminal

Use Git and Python 3.10 or newer. Python serves the static files on your computer. The calculations run in your browser. On Windows you can replace `python` with `py`.

```sh
git clone https://github.com/bini804/PhrasePath.git
cd PhrasePath
python -m http.server 8180 --bind 127.0.0.1
```

Visit [localhost on port 8180](http://127.0.0.1:8180/). Stop the server with Ctrl+C. With Node.js 20 or newer, run the tests from the same folder.

```sh
node --test test.cjs
```

### Architecture

```mermaid
flowchart LR
    A["Tagged sentences"] --> B["Sequence inference"]
    B --> C["Word tags"]
```

