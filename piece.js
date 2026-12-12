const WHITE = "white";
const BLACK = "black";

class Piece {
    constructor(color, row, col, board) {
        // color indicates the color black or white, row and column indicate the position
        if (color !== "white" && color !== "black") {
            throw new Error("Piece: invalid color!");
        } else if (row < 0 || row >= 8) {
            throw new Error("Piece: invalid row!");
        } else if (col < 0 || col >= 8) {
            throw new Error("Piece: invalid column!");
        } else if (board === null || board === undefined) {
            throw new Error("Piece: board not set!");
        }

        this.color = color;
        this.row = row;
        this.col = col;
        this.board = board;  // The chessboard carrying the piece
    }

    can_move(dest_row, dest_col) {
        throw new Error("Override in subclass");
    }

    remove_piece() {
        this.board.set_piece(this.row, this.col, null);
        this.row = -1;
        this.col = -1;
        return this;
    }

    get_color() {
        return this.color;
    }
}

// King piece, extends Piece
class King extends Piece {
    constructor(color, row, col, board) {
        super(color, row, col, board);
    }

    toString() {
        return "King";
    }

    can_move(dest_row, dest_col) {
        // Can not move to the same location
        if (this.row === dest_row && this.col === dest_col) {
            return false;
        }
        if (Math.abs(this.row - dest_row) <= 1 && Math.abs(this.col - dest_col) <= 1) {
            return true;
        }

        const castling = [
            ["white", 0, 4, 0, 6],  // G1
            ["white", 0, 4, 0, 2],  // C1
            ["black", 7, 4, 7, 6],  // G8
            ["black", 7, 4, 7, 2],  // C8
        ];
        return castling.some(
            ([c, r, col, dr, dc]) =>
                c === this.color &&
                r === this.row &&
                col === this.col &&
                dr === dest_row &&
                dc === dest_col
        );
    }
}

// Queen piece, extends Piece
class Queen extends Piece {
    constructor(color, row, col, board) {
        super(color, row, col, board);
    }

    toString() {
        return "Queen";
    }

    can_move(dest_row, dest_col) {
        if (this.row === dest_row && this.col === dest_col) {
            return false;
        }

        if (Math.abs(this.row - dest_row) === Math.abs(this.col - dest_col)) {
            return true;
        }

        return this.row === dest_row || this.col === dest_col;
    }
}

// Bishop piece, extends Piece
class Bishop extends Piece {
    constructor(color, row, col, board) {
        super(color, row, col, board);
    }

    toString() {
        return "Bishop";
    }

    can_move(dest_row, dest_col) {
        if (this.row === dest_row && this.col === dest_col) {
            return false;
        }

        return Math.abs(this.row - dest_row) === Math.abs(this.col - dest_col);
    }
}

class Rook extends Piece {
    constructor(color, row, col, board) {
        super(color, row, col, board);
    }

    toString() {
        return "Rook";
    }

    can_move(dest_row, dest_col) {
        if (this.row === dest_row && this.col === dest_col) {
            return false;
        }

        return this.row === dest_row || this.col === dest_col;
    }
}

class Knight extends Piece {
    constructor(color, row, col, board) {
        super(color, row, col, board);
    }

    toString() {
        return "Knight";
    }

    can_move(dest_row, dest_col) {
        if (Math.abs(this.row - dest_row) === 1 && Math.abs(this.col - dest_col) === 2) {
            return true;
        }

        return Math.abs(this.row - dest_row) === 2 && Math.abs(this.col - dest_col) === 1;
    }
}

class Pawn extends Piece {
    constructor(color, row, col, board) {
        super(color, row, col, board);
    }

    toString() {
        return "Pawn";
    }

    can_move(dest_row, dest_col) {
        // A target available to attack on the same board
        const target = this.board.get_piece(dest_row, dest_col);

        // White pawn go from 2 to 8, two-step move allowed at 2
        if (this.color === WHITE) {
            if (this.row === dest_row - 1 && this.col === dest_col && target === null) {
                return true;
            } else if (this.row === 1 && this.row === dest_row - 2 && this.col === dest_col && target === null) {
                return true;
            }

            // Special case for captures
            return this.row === dest_row - 1 && Math.abs(this.col - dest_col) === 1 && target !== null;

        // Black pawn go from 7 to 1, two-step move allowed at 7
        } else if (this.color === BLACK) {
            if (this.row === dest_row + 1 && this.col === dest_col && target === null) {
                return true;
            } else if (this.row === 6 && this.row === dest_row + 2 && this.col === dest_col && target === null) {
                return true;
            }

            // Special case for captures
            return this.row === dest_row + 1 && Math.abs(this.col - dest_col) === 1 && target !== null;

        } else {
            throw new Error("Piece: did not assign color!");
        }
    }

    promotion(new_piece_type) {
        if ((this.row === 7 && this.color === "white") || (this.row === 0 && this.color === "black")) {
            // record position
            const row = this.row;
            const col = this.col;
            let new_piece;

            if (new_piece_type === "King") {
                throw new Error("Piece: King cannot be the result of promotion!");
            } else if (new_piece_type === "Queen") {
                new_piece = new Queen(this.color, row, col, this.board);
            } else if (new_piece_type === "Bishop") {
                new_piece = new Bishop(this.color, row, col, this.board);
            } else if (new_piece_type === "Rook") {
                new_piece = new Rook(this.color, row, col, this.board);
            } else if (new_piece_type === "Knight") {
                new_piece = new Knight(this.color, row, col, this.board);
            } else {
                throw new Error("Piece: invalid piece!");
            }

            // Remove pawn first
            storage.remove_existing_piece(storage.to_grid_data(this.row, this.col));
            // Add promoted piece after that
            this.board.set_piece(row, col, new_piece);
            const info = [new_piece_type, this.color, storage.to_grid_data(this.row, this.col)];
            storage.insert_new_piece(info);
        }
    }
}