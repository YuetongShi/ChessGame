let game = null;
let dragOrigin = null;

function init_gameplay() {
    storage.initialize_board();
    game = new Game();
    render_board();
}

function show_promotion_picker(color, on_select) {
    let modal = document.getElementById("promo-modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "promo-modal";
        Object.assign(modal.style, {
            position: "fixed",
            inset: "0",
            background: "rgba(35, 45, 52, 0.8)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: "9999",
        });
        document.body.appendChild(modal);
    }

    modal.innerHTML = "";
    const box = document.createElement("div");
    Object.assign(box.style, {
        background: "#435763",
        border: "2px solid #f3dfba",
        borderRadius: "10px",
        padding: "18px 24px",
        textAlign: "center",
        color: "#f5f5f5",
        fontFamily: "Arial, sans-serif",
    });

    const title = document.createElement("div");
    title.textContent = "Choose Promotion Piece";
    title.style.fontWeight = "bold";
    box.appendChild(title);

    const choices_div = document.createElement("div");
    Object.assign(choices_div.style, {
        display: "flex",
        gap: "12px",
        marginTop: "12px",
    });

    const prefix = color === "white" ? "w" : "b";
    ["Queen", "Rook", "Bishop", "Knight"].forEach((piece_type) => {
        const btn = document.createElement("button");
        Object.assign(btn.style, {
            background: "#f3dfba",
            border: "none",
            borderRadius: "6px",
            padding: "6px",
            cursor: "pointer",
        });

        const img = document.createElement("img");
        img.src = `Graphics/${prefix}_${piece_type.toLowerCase()}.png`;
        img.width = 60;
        img.height = 60;
        btn.appendChild(img);

        btn.onclick = () => {
            modal.style.display = "none";
            on_select(piece_type);
        };
        choices_div.appendChild(btn);
    });

    box.appendChild(choices_div);
    modal.appendChild(box);
    modal.style.display = "flex";
}

function update_endgame_banner() {
    let banner = document.getElementById("endgame-banner");
    const game_over = game.checkmate || game.tie;

    if (!game_over) {
        if (banner) {
            banner.style.display = "none";
        }
        return;
    }

    if (!banner) {
        banner = document.createElement("div");
        banner.id = "endgame-banner";
        Object.assign(banner.style, {
            position: "fixed",
            top: "24px",
            left: "50%",
            transform: "translateX(-50%)",
            backgroundColor: "#435763",
            color: "#f5f5f5",
            border: "2px solid #f3dfba",
            borderRadius: "8px",
            padding: "12px 28px",
            fontSize: "22px",
            fontWeight: "bold",
            fontFamily: "Arial, sans-serif",
            boxShadow: "0 6px 20px rgba(0, 0, 0, 0.28)",
            zIndex: "9998",
            textAlign: "center",
        });
        document.body.appendChild(banner);
    }

    if (game.checkmate) {
        const winner = game.turn === "white" ? "Black" : "White";
        banner.textContent = `Checkmate! (${winner} wins)`;
    } else if (game.tie) {
        banner.textContent = "Tie!";
    }
    banner.style.display = "block";
}

function handle_drop(dest_row, dest_col) {
    const game_over = game.checkmate || game.tie;
    if (!dragOrigin || game_over) return;

    const { row, col, piece } = dragOrigin;
    dragOrigin = null;

    if (game.is_valid_move(row, col, dest_row, dest_col)) {
        const is_promotion =
            piece instanceof Pawn &&
            ((piece.color === "white" && dest_row === 7) ||
                (piece.color === "black" && dest_row === 0));

        if (is_promotion) {
            show_promotion_picker(piece.color, (promo_type) => {
                game.apply_move(row, col, dest_row, dest_col, promo_type);
                log_move_status();
                render_board();
            });
            return;
        } else {
            game.apply_move(row, col, dest_row, dest_col);
            log_move_status();
        }
    } else {
        console.log("Move Applied Failed!");
    }

    render_board();
}

function log_move_status() {
    console.log("Move Applied Successfully!");
    console.log(game.last_six_rounds[game.last_six_rounds.length - 1]);
    if (game.checkmate) {
        console.log("Checkmate!");
    }
    if (game.tie) {
        console.log("Tie!");
    }
}

function apply_square_style(square, row, col, checked_king) {
    const is_light = (row + col) % 2 === 1;
    const is_checked_king =
        checked_king !== null &&
        checked_king.row === row &&
        checked_king.col === col;

    if (is_checked_king) {
        square.style.backgroundColor = "#d4a359";
        square.style.boxShadow = "inset 0 0 14px rgba(140, 90, 25, 0.85)";
    } else {
        square.style.backgroundColor = is_light ? "#f3dfba" : "#607b8b";
        square.style.boxShadow = "none";
    }
}

function render_board() {
    const board_el = document.getElementById("chessboard");
    if (!board_el) {
        throw new Error('Element with id="chessboard" not found in board.html!');
    }

    const game_over = game.checkmate || game.tie;
    const checked_king = game.is_in_check(game.turn)
        ? game.chessboard.get_king(game.turn)
        : null;

    // Update optional status elements if present in your board.html
    const turn_el = document.getElementById("turn-label");
    if (turn_el) {
        if (game.checkmate) {
            const winner = game.turn === "white" ? "BLACK" : "WHITE";
            turn_el.textContent = `Checkmate! ${winner} wins!`;
        } else if (game.tie) {
            turn_el.textContent = "Tie!";
        } else {
            turn_el.textContent = `Turn: ${game.turn.toUpperCase()}`;
        }
    }
    const move_el = document.getElementById("move-label");
    if (move_el) {
        move_el.textContent = `Movements: ${game.movements}`;
    }

    // Update top banner for Checkmate! / Tie!
    update_endgame_banner();

    // Check if board.html already pre-created 64 square elements inside #chessboard
    const existing_squares = board_el.querySelectorAll("[data-row][data-col]");
    if (existing_squares.length === 64) {
        existing_squares.forEach((sq) => {
            const r = parseInt(sq.dataset.row, 10);
            const c = parseInt(sq.dataset.col, 10);
            sq.innerHTML = "";
            apply_square_style(sq, r, c, checked_king);
            sq.ondragover = (e) => e.preventDefault();
            sq.ondrop = (e) => {
                e.preventDefault();
                handle_drop(r, c);
            };
            append_piece_sprite(sq, r, c, game_over);
        });
        return;
    }

    // Otherwise render the 8x8 board (with 1-8 & A-H coordinates) directly inside #chessboard
    board_el.innerHTML = "";
    Object.assign(board_el.style, {
        display: "grid",
        gridTemplateColumns: "32px repeat(8, 76px)",
        gridTemplateRows: "repeat(8, 76px) 32px",
        alignItems: "center",
        justifyItems: "center",
        backgroundColor: "#435763",
        padding: "28px 28px 12px 12px",
        borderRadius: "4px",
        width: "fit-content",
    });

    for (let row = 7; row >= 0; row--) {
        const rank_label = document.createElement("div");
        rank_label.textContent = String(row + 1);
        Object.assign(rank_label.style, {
            color: "#f5f5f5",
            fontWeight: "bold",
            fontSize: "16px",
            userSelect: "none",
        });
        board_el.appendChild(rank_label);

        for (let col = 0; col < 8; col++) {
            const square = document.createElement("div");
            Object.assign(square.style, {
                width: "76px",
                height: "76px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
            });
            apply_square_style(square, row, col, checked_king);

            square.ondragover = (e) => e.preventDefault();
            square.ondrop = (e) => {
                e.preventDefault();
                handle_drop(row, col);
            };

            append_piece_sprite(square, row, col, game_over);
            board_el.appendChild(square);
        }
    }

    // Bottom corner spacer + A-H labels
    board_el.appendChild(document.createElement("div"));
    for (let col = 0; col < 8; col++) {
        const file_label = document.createElement("div");
        file_label.textContent = String.fromCharCode(65 + col);
        Object.assign(file_label.style, {
            color: "#f5f5f5",
            fontWeight: "bold",
            fontSize: "16px",
            userSelect: "none",
        });
        board_el.appendChild(file_label);
    }
}

function append_piece_sprite(square, row, col, game_over) {
    const piece = game.chessboard.get_piece(row, col);
    if (!piece) return;

    const img = document.createElement("img");
    const prefix = piece.color === "white" ? "w" : "b";
    img.src = `Graphics/${prefix}_${piece.toString().toLowerCase()}.png`;
    Object.assign(img.style, {
        width: "64px",
        height: "64px",
        userSelect: "none",
    });

    const can_drag = !game_over && piece.color === game.turn;
    img.draggable = can_drag;
    img.style.cursor = can_drag ? "grab" : "not-allowed";

    if (can_drag) {
        img.ondragstart = () => {
            dragOrigin = { row, col, piece };
        };
        img.ondragend = () => {
            dragOrigin = null;
        };
    }

    square.appendChild(img);
}

window.addEventListener("DOMContentLoaded", () => {
    init_gameplay();
});