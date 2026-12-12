class Game {
    constructor() {
        this.chessboard = new ChessBoard();
        this.turn = "white";
        this.chessboard.fill_board();
        this.checkmate = false;
        this.tie = false;
        this.last_six_rounds = [];   // To judge whether it ties due to repetition
        this.movements = 0;          // number of moves that have successfully finished
    }

    is_visible(row, col, dest_row, dest_col, piece) {
        // No need to consider knight
        if (piece instanceof Knight) {
            return true;
        }

        // to see horizontal, vertical or diagonal
        const row_change = dest_row - row;
        const col_change = dest_col - col;
        // One if there is a change, 0 if not, to determine horizontal, vertical or diagonal, ignore direction
        const step_row = row_change !== 0 ? Math.trunc(row_change / Math.abs(row_change)) : 0;
        const step_col = col_change !== 0 ? Math.trunc(col_change / Math.abs(col_change)) : 0;

        let current_row = row + step_row;
        let current_col = col + step_col;

        while (current_row !== dest_row || current_col !== dest_col) {
            if (this.chessboard.get_piece(current_row, current_col) !== null) {
                return false;
            }

            current_row += step_row;
            current_col += step_col;
        }

        return true;
    }

    is_in_check(color) {
        const king = this.chessboard.get_king(color);
        const opponent_color = color === "white" ? "black" : "white";
        const opponents = this.chessboard.get_pieces(opponent_color);

        for (const opp of opponents) {
            if (opp.can_move(king.row, king.col) && this.is_visible(opp.row, opp.col, king.row, king.col, opp)) {
                return true;
            }
        }
        return false;
    }

    is_castling(row, col, dest_row, dest_col) {
        // only to judge is it a castling move, does not consider valid or not
        const piece = this.chessboard.get_piece(row, col);
        if (!(piece instanceof King)) {
            return false;
        }
        // E1 to C1 (0, 4) to (0, 2). E1 to G1 (0, 4) to (0, 6)
        const castling_moves = [
            [0, 4, 0, 6],
            [0, 4, 0, 2],
            [7, 4, 7, 6],
            [7, 4, 7, 2],
        ];
        const is_match = castling_moves.some(
            ([r, c, dr, dc]) => r === row && c === col && dr === dest_row && dc === dest_col
        );
        if (!is_match) {
            return false;
        }

        return true;
    }

    is_valid_castling(row, col, dest_row, dest_col) {
        if (!this.is_castling(row, col, dest_row, dest_col)) {
            return false;
        }

        const target_piece = this.chessboard.get_piece(row, col);
        if (!(target_piece instanceof King)) {
            return false;
        }

        // Letter is column, number is row
        const rook_col = dest_col === 6 ? 7 : 0;    // dest_row is for the King, not the Rook
        const rook = this.chessboard.get_piece(row, rook_col);
        if (!(rook instanceof Rook)) {
            return false;
        }

        // To prevent edge case: Opponent Rook comes to the position
        if (rook.get_color() !== target_piece.get_color()) {
            return false;
        }

        if (!this.is_visible(row, col, dest_row, rook_col, target_piece)) {
            return false;
        }

        const king_moved = storage.get_has_moved(storage.to_grid_data(row, col));
        // Impossible to be empty since already checked whether it is a rook
        const rook_moved = storage.get_has_moved(storage.to_grid_data(row, rook_col));

        if (rook_moved || king_moved) {
            return false;
        }

        // King cannot castle out of, through, or into check
        if (this.is_in_check(target_piece.color)) {
            return false;
        }

        const step_col = dest_col === 6 ? 5 : 3;
        for (const test_col of [step_col, dest_col]) {
            this.chessboard.set_piece(row, col, null);
            this.chessboard.set_piece(row, test_col, target_piece);
            target_piece.row = row;
            target_piece.col = test_col;

            const in_check = this.is_in_check(target_piece.color);

            // Restore board state
            this.chessboard.set_piece(row, test_col, null);
            this.chessboard.set_piece(row, col, target_piece);
            target_piece.row = row;
            target_piece.col = col;

            if (in_check) {
                return false;
            }
        }

        return true;
    }

    // En passant, destination is for current piece, not target piece
    is_enpassant(row, col, dest_row, dest_col) {
        const piece = this.chessboard.get_piece(row, col);
        const target = this.chessboard.get_piece(dest_row, dest_col);
        // Must be pawn
        if (!(piece instanceof Pawn)) {
            return false;
        }

        // Check diagonal direction or not
        if (Math.abs(dest_col - col) !== 1) {
            return false;
        }

        if (piece.color === "white") {
            // from 5 to 6, diagonally arrive at empty square
            return dest_row - row === 1 && target === null;
        } else {
            // black from 4 to 3
            return dest_row - row === -1 && target === null;
        }
    }

    // Must be passing by the current pawn, and have just moved
    is_valid_enpassant(row, col, dest_row, dest_col) {
        if (!this.is_enpassant(row, col, dest_row, dest_col)) {
            return false;
        }

        const piece = this.chessboard.get_piece(row, col);
        if (!(piece instanceof Pawn)) {
            throw new Error("Piece selected for enpassant is not a Pawn!");
        }

        // White pawn must be at 5 (4,n), black pawn at 4 (3,n)
        if ((piece.color === "white" && row !== 4) || (piece.color === "black" && row !== 3)) {
            return false;
        }

        // Same row, adjacent column, column is same as the destination
        const captured_pawn = this.chessboard.get_piece(row, dest_col);
        if (!(captured_pawn instanceof Pawn) || captured_pawn.color === piece.color) {
            return false;
        }

        const captured_position = storage.to_grid_data(row, dest_col);
        // Opponent pawn must have just moved on the previous turn
        if (storage.get_last_move(captured_position) !== this.movements - 1) {
            return false;
        }

        // Opponent pawn must have advanced 2 squares in a single move
        const previous_position = storage.get_previous_position(captured_position);
        if (previous_position === null) {
            return false;
        }
        const previous_row = parseInt(previous_position[1], 10) - 1;
        return Math.abs(row - previous_row) === 2;
    }

    is_valid_move(row, col, dest_row, dest_col) {
        // Cannot move if it is not a valid square
        if (!(is_valid_square(row, col) && is_valid_square(dest_row, dest_col))) {
            return false;
        }
        if (row === dest_row && col === dest_col) {
            return false;
        }

        // Cannot move if it is not your turn
        const piece = this.chessboard.get_piece(row, col);
        if (piece === null || piece.color !== this.turn) {
            return false;
        }

        // Cannot move if the destination has a piece of the same color
        const target = this.chessboard.get_piece(dest_row, dest_col);
        if (target !== null && target.color === piece.color) {
            return false;
        }

        // Special move: Castling
        if (this.is_castling(row, col, dest_row, dest_col)) {
            return this.is_valid_castling(row, col, dest_row, dest_col);
        }

        // Special move: En passant
        let en_passant = false;
        if (this.is_enpassant(row, col, dest_row, dest_col)) {
            if (!this.is_valid_enpassant(row, col, dest_row, dest_col)) {
                return false;
            }
            en_passant = true;
        } else {
            // Cannot move if it is not a valid move
            if (!(piece.can_move(dest_row, dest_col) && this.is_visible(row, col, dest_row, dest_col, piece))) {
                return false;
            }
        }

        // Try the move on board to ensure player does not leave their own King in check
        const captured_ep_pawn = en_passant ? this.chessboard.get_piece(row, dest_col) : null;

        this.chessboard.set_piece(row, col, null);
        this.chessboard.set_piece(dest_row, dest_col, piece);
        piece.row = dest_row;
        piece.col = dest_col;
        if (en_passant) {
            this.chessboard.set_piece(row, dest_col, null);
        }

        const leaves_king_in_check = this.is_in_check(piece.color);

        // Rollback simulation
        this.chessboard.set_piece(row, col, piece);
        this.chessboard.set_piece(dest_row, dest_col, target);
        piece.row = row;
        piece.col = col;
        if (en_passant) {
            this.chessboard.set_piece(row, dest_col, captured_ep_pawn);
        }

        return !leaves_king_in_check;
    }

    has_available_move() {
        const pieces = this.chessboard.get_pieces(this.turn);

        for (const piece of pieces) {
            for (let col = 0; col < 8; col++) {
                for (let row = 0; row < 8; row++) {
                    if (this.is_valid_move(piece.row, piece.col, row, col)) {
                        return true;
                    }
                }
            }
        }

        return false;
    }

    is_checkmate() {
        // No available move for current turn, in check, current turn lose
        if (this.is_in_check(this.turn) && !this.has_available_move()) {
            this.checkmate = true;
            return true;
        }
        return false;
    }

    is_tie() {
        // Repetition check
        if (this.last_six_rounds.length === 12) {
            const r1 = JSON.stringify(this.last_six_rounds.slice(0, 4));
            const r2 = JSON.stringify(this.last_six_rounds.slice(4, 8));
            const r3 = JSON.stringify(this.last_six_rounds.slice(8, 12));
            if (r1 === r2 && r2 === r3) {
                this.tie = true;
                return true;
            }
        }

        // Current turn player has nowhere to go while other player is not checking
        if (!this.is_in_check(this.turn) && !this.has_available_move()) {
            this.tie = true;
            return true;
        }

        const white_pieces = this.chessboard.get_pieces("white");
        const black_pieces = this.chessboard.get_pieces("black");
        if (white_pieces.length === 1 && black_pieces.length === 1) {
            this.tie = true;
            return true;
        }

        return false;
    }

    apply_move(row, col, dest_row, dest_col, promotion_type = "Queen") {
        if (!this.is_valid_move(row, col, dest_row, dest_col)) {
            throw new Error(`Game: Invalid move from (${row}, ${col}) to (${dest_row}, ${dest_col})!`);
        }

        const piece = this.chessboard.get_piece(row, col);
        const target = this.chessboard.get_piece(dest_row, dest_col);
        const old_pos = storage.to_grid_data(row, col);
        const new_pos = storage.to_grid_data(dest_row, dest_col);

        // 1. Special move: Castling (move both King and Rook)
        if (this.is_castling(row, col, dest_row, dest_col)) {
            const rook_col = dest_col === 6 ? 7 : 0;
            const new_rook_col = dest_col === 6 ? 5 : 3;
            const rook = this.chessboard.get_piece(row, rook_col);

            // Move King
            this.chessboard.set_piece(row, col, null);
            this.chessboard.set_piece(dest_row, dest_col, piece);
            piece.row = dest_row;
            piece.col = dest_col;
            storage.update_move(old_pos, new_pos, this.movements);

            // Move Rook
            const old_rook_pos = storage.to_grid_data(row, rook_col);
            const new_rook_pos = storage.to_grid_data(row, new_rook_col);
            this.chessboard.set_piece(row, rook_col, null);
            this.chessboard.set_piece(row, new_rook_col, rook);
            rook.row = row;
            rook.col = new_rook_col;
            storage.update_move(old_rook_pos, new_rook_pos, this.movements);

        // 2. Special move: En passant (remove adjacent pawn, then advance pawn)
        } else if (this.is_enpassant(row, col, dest_row, dest_col)) {
            const captured_pawn = this.chessboard.get_piece(row, dest_col);
            const captured_pos = storage.to_grid_data(row, dest_col);

            captured_pawn.remove_piece();
            storage.remove_existing_piece(captured_pos);

            this.chessboard.set_piece(row, col, null);
            this.chessboard.set_piece(dest_row, dest_col, piece);
            piece.row = dest_row;
            piece.col = dest_col;
            storage.update_move(old_pos, new_pos, this.movements);

        // 3. Standard move or capture
        } else {
            if (target !== null) {
                target.remove_piece();
                storage.remove_existing_piece(new_pos);
            }

            this.chessboard.set_piece(row, col, null);
            this.chessboard.set_piece(dest_row, dest_col, piece);
            piece.row = dest_row;
            piece.col = dest_col;
            storage.update_move(old_pos, new_pos, this.movements);

            // Check for Pawn Promotion after moving to the final rank
            if (piece instanceof Pawn && (
                (piece.color === "white" && dest_row === 7) ||
                (piece.color === "black" && dest_row === 0)
            )) {
                piece.promotion(promotion_type);
            }
        }

        // 4. Update move history (keep last 12 half-moves for repetition tie check)
        this.last_six_rounds.push([row, col, dest_row, dest_col]);
        if (this.last_six_rounds.length > 12) {
            this.last_six_rounds.shift();
        }

        // 5. Advance turn counter, switch player, and evaluate end-of-game flags
        this.movements += 1;
        this.turn = this.turn === "white" ? "black" : "white";
        this.is_checkmate();
        this.is_tie();
    }
}