const piece_names = ['Rook', 'Knight', 'Bishop', 'Queen', 'King', 'Bishop', 'Knight', 'Rook'];
const grid_letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

// In-memory fallback store (automatically backed by localStorage in browser)
let memory_store = {};

function _read_db(db_path = "chess_storage.json") {
    if (typeof window !== "undefined" && window.localStorage) {
        const raw = window.localStorage.getItem(db_path);
        return raw ? JSON.parse(raw) : [];
    }
    return memory_store[db_path] ? JSON.parse(JSON.stringify(memory_store[db_path])) : [];
}

function _write_db(pieces, db_path = "chess_storage.json") {
    if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(db_path, JSON.stringify(pieces));
    } else {
        memory_store[db_path] = JSON.parse(JSON.stringify(pieces));
    }
}

// 1. Convert axis to grid data, for example: (0,0) to A1, (5, 2) to F3
function to_grid_data(row, col) {
    return letters[col] + String(row + 1);
}

// Initialization of the board storage (JSON)
function initialize_board(db_path = "chess_storage.json") {
    // 2. Clear old data for each gameplay
    const initial_pieces = [];
    let next_id = 1;

    // 3. Prepare all 32 pieces in a list
    for (let col = 0; col < 8; col++) {
        // White back rank (row 0) & pawns (row 1)
        const w_back = to_grid_data(0, col);
        const w_pawn = to_grid_data(1, col);
        initial_pieces.push({
            id: next_id++,
            name: piece_names[col],
            color: 'white',
            initial_position: w_back,
            previous_position: null,
            current_position: w_back,
            has_moved: false,
            last_move: 0
        });
        initial_pieces.push({
            id: next_id++,
            name: 'Pawn',
            color: 'white',
            initial_position: w_pawn,
            previous_position: null,
            current_position: w_pawn,
            has_moved: false,
            last_move: 0
        });

        // Black back rank (row 7) & pawns (row 6)
        const b_back = to_grid_data(7, col);
        const b_pawn = to_grid_data(6, col);
        initial_pieces.push({
            id: next_id++,
            name: piece_names[col],
            color: 'black',
            initial_position: b_back,
            previous_position: null,
            current_position: b_back,
            has_moved: false,
            last_move: 0
        });
        initial_pieces.push({
            id: next_id++,
            name: 'Pawn',
            color: 'black',
            initial_position: b_pawn,
            previous_position: null,
            current_position: b_pawn,
            has_moved: false,
            last_move: 0
        });
    }

    // 4. Save all 32 entries at once
    _write_db(initial_pieces, db_path);
}

// Add a piece to the board, mostly used for promotion
function insert_new_piece(piece_info, db_path = "chess_storage.json") {
    // piece_info is a list consisting of name, color and initial position [name, color, position]
    if (piece_info.length !== 3) {
        throw new Error('Storage: Piece info must have exactly 3 elements to be inserted');
    }

    const [name, color, position] = piece_info;
    if (color !== 'white' && color !== 'black') {
        throw new Error("Storage: Invalid color!");
    }

    const pieces = _read_db(db_path);
    const next_id = pieces.length > 0 ? Math.max(...pieces.map(p => p.id)) + 1 : 1;

    pieces.push({
        id: next_id,
        name: name,
        color: color,
        initial_position: position,
        previous_position: null,
        current_position: position,
        has_moved: false,
        last_move: 0
    });

    _write_db(pieces, db_path);
}

// Remove an existing piece, used for capture and promotion
function remove_existing_piece(position, db_path = "chess_storage.json") {
    // Check position format before touching the storage
    if (position.length !== 2) {
        throw new Error(`Storage: Invalid position '${position}' to remove!`);
    }

    const pieces = _read_db(db_path);
    const remaining = pieces.filter(p => p.current_position !== position);

    // Fail fast if no piece was actually at that position
    if (remaining.length === pieces.length) {
        throw new Error(`Storage: No piece found at position '${position}' to remove!`);
    }

    _write_db(remaining, db_path);
}

// Update a piece's position and move status after a standard move, last_move is the current round number
function update_move(old_position, new_position, last_move, db_path = "chess_storage.json") {
    if (old_position.length !== 2 || new_position.length !== 2) {
        throw new Error("Storage: Invalid position!");
    }

    const pieces = _read_db(db_path);
    const target = pieces.find(p => p.current_position === old_position);

    // Fail fast if no piece existed at old_position
    if (!target) {
        throw new Error("Storage: No piece found!");
    }

    target.previous_position = target.current_position;
    target.current_position = new_position;
    target.has_moved = true;
    target.last_move = last_move;

    _write_db(pieces, db_path);
}

// Get the turn number of the piece's last move by its current position
function get_last_move(current_position, db_path = "chess_storage.json") {
    if (current_position.length !== 2) {
        throw new Error(`Storage: Invalid current position '${current_position}'!`);
    }

    const pieces = _read_db(db_path);
    const target = pieces.find(p => p.current_position === current_position);

    // The square is empty
    if (!target) {
        throw new Error(`Storage: No piece found at position '${current_position}'!`);
    }

    return target.last_move;
}

// Get whether the piece has moved by its current position, use to_grid_data beforehand!
function get_has_moved(current_position, db_path = "chess_storage.json") {
    if (current_position.length !== 2) {
        throw new Error("Storage: Invalid current position!");
    }

    const pieces = _read_db(db_path);
    const target = pieces.find(p => p.current_position === current_position);

    // If the square is empty, raise error
    if (!target) {
        throw new Error("Storage: No piece found!");
    }

    return Boolean(target.has_moved);
}

// Get the piece's previous position by its current position
function get_previous_position(current_position, db_path = "chess_storage.json") {
    if (current_position.length !== 2) {
        throw new Error(`Storage: Invalid current position '${current_position}'!`);
    }

    const pieces = _read_db(db_path);
    const target = pieces.find(p => p.current_position === current_position);

    // Raise exception if the square is empty
    if (!target) {
        throw new Error(`Storage: No piece found at position '${current_position}'!`);
    }

    return target.previous_position;
}

// Expose as a global `storage` namespace so `storage.xxx()` calls in piece.js / game.js work identically
const storage = {
    to_grid_data,
    initialize_board,
    insert_new_piece,
    remove_existing_piece,
    update_move,
    get_last_move,
    get_has_moved,
    get_previous_position
};