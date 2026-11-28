<p align="center">
  <img src="./Resources/icon.png" alt="Mohar app icon" width="120">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Tauri-2-FFC131?logo=tauri&logoColor=white" alt="Tauri 2">
  <img src="https://img.shields.io/badge/Rust-stable-000000?logo=rust&logoColor=white" alt="Rust">
  <img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5">
  <img src="https://img.shields.io/badge/SQLite-rusqlite-003B57?logo=sqlite&logoColor=white" alt="SQLite with rusqlite">
</p>

<p align="center"><sub>A desktop finance tracker for managing transactions and understanding spending trends.</sub></p>

# Mohar

## Features

- Record, edit, filter, and categorize transactions
- Review income, expenses, and balance in the dashboard
- Explore trends and category breakdowns in charts
- Display amounts in your selected currency
- Browse transactions with 50 records per page
- Export transactions as CSV or save a complete JSON backup
- Restore transactions and categories from a JSON backup

Import and export open a file dialog so you can choose the file and destination. Restoring a backup replaces the current transactions and categories.

## Development

### Requirements

- Node.js and npm
- Rust toolchain
- Platform prerequisites for Tauri 2

### Run the app

```sh
npm install
npm run tauri dev
```

### Build

```sh
npm run tauri build
```
