class ChessBoard {
    constructor() {
        // square is a 2D list of Piece, starting from index 0, (0,0) for A1, (0, 1) for B1, null for empty
        this.square = Array.from({ length: 8 }, () => Array(8).fill(null));
    }

    // Initialize by filling the board at the start of the game
    fill_board() {
        // King, row = 0 and col = 4 for E1
        this.square[0][4] = new King("white", 0, 4, this);
        this.square[7][4] = new King("black", 7, 4, this);

        // Queen
        this.square[0][3] = new Queen("white", 0, 3, this);
        this.square[7][3] = new Queen("black", 7, 3, this);

        // Rook, A1 and H1 (0, 7) for white
        this.square[0][0] = new Rook("white", 0, 0, this);
        this.square[7][0] = new Rook("black", 7, 0, this);
        this.square[0][7] = new Rook("white", 0, 7, this);
        this.square[7][7] = new Rook("black", 7, 7, this);

        // Knight, B1 and G1 for white
        this.square[0][1] = new Knight("white", 0, 1, this);
        this.square[7][1] = new Knight("black", 7, 1, this);
        this.square[0][6] = new Knight("white", 0, 6, this);
        this.square[7][6] = new Knight("black", 7, 6, this);

        // Bishop, C1 and F1 for white
        this.square[0][2] = new Bishop("white", 0, 2, this);
        this.square[7][2] = new Bishop("black", 7, 2, this);
        this.square[0][5] = new Bishop("white", 0, 5, this);
        this.square[7][5] = new Bishop("black", 7, 5, this);

        // Pawn
        for (let i = 0; i < 8; i++) {
            this.square[1][i] = new Pawn("white", 1, i, this);
            this.square[6][i] = new Pawn("black", 6, i, this);
        }
    }

    // Whether a cell is empty
    is_occupied(row, col) {
        return this.square[row][col] !== null;
    }

    get_piece(row, col) {
        // Get a piece object if it is occupied, otherwise return null
        return this.square[row][col];
    }

    set_piece(row, col, value) {
        this.square[row][col] = value;
    }

    get_pieces(color) {
        // Get all the pieces on the board of a given color
        const pieces = [];
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {
                const piece = this.square[i][j];
                if (piece !== null && piece.color === color) {
                    pieces.push(piece);
                }
            }
        }
        return pieces;
    }

    get_king(color) {
        for (const piece of this.get_pieces(color)) {
            if (piece instanceof King) {
                return piece;
            }
        }
        throw new Error("King does not exist!");
    }
}

function is_valid_square(row, col) {
    return row >= 0 && row <= 7 && col >= 0 && col <= 7;
}