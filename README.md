# ChessGame (JS + JSON Demo)

**[Play Live Demo on GitHub Pages](https://yuetongshi.github.io/ChessGame/board.html)**

A pure client-side JavaScript port of the Python Chess engine, built as an interactive browser demo using JSON storage (`localStorage`).

> **Note:** Since GitHub Pages only hosts static files and cannot execute a Python/SQLite backend, this repository serves as a lightweight **JavaScript + JSON** demo so the game can be played directly in the browser.
>
> * **Ported by AI from human-made hand written Python code** ([Source](https://github.com/YuetongShi/Chess))
> * **Tested and regulated by human**

## Features
* **Full Chess Ruleset:** Standard movement, castling, en passant, pawn promotion, check highlighting, checkmate, and draw/tie detection (stalemate, 3-fold repetition, insufficient material).
* **Drag-and-Drop Gameplay:** Turn-locked piece dragging with automatic snap-back on illegal moves.
* **Zero-Backend Persistence:** Uses JSON (`localStorage`) in place of SQLite to track move history, castling rights, and board state.

## Project Structure
* `board.html` / `board.css` — Board layout and styling
* `gameplay.js` — Drag-and-drop UI controller and visual highlights
* `game.js` — Core rule validation and game state engine
* `chessboard.js` — 8x8 board representation
* `piece.js` — Piece movement rules and promotion logic
* `storage.js` — JSON-based state persistence
* `Graphics/` — Piece sprites

## Run Locally
Open `board.html` directly in any modern browser—no build tools or backend server required.
