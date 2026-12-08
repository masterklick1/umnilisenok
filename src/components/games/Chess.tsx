import { useLanguage } from "@/contexts/LanguageContext";
import { useMemo, useState } from "react";
import { Chess as ChessEngine, type Square, type Move } from "chess.js";

export interface ChessPiece {
  type: "king" | "queen" | "rook" | "bishop" | "knight" | "pawn";
  color: "white" | "black";
}

interface ChessProps {
  gameState: {
    board: (ChessPiece | null)[][];
    currentPlayer: string;
    moves?: string[];
  };
  isMyTurn: boolean;
  myColor: "white" | "black";
  onMove: (newState: Record<string, unknown>, winnerId?: string, draw?: boolean) => void;
  myId: string;
  opponentId: string;
}

const SYMBOLS: Record<string, string> = {
  wk: "♔", wq: "♕", wr: "♖", wb: "♗", wn: "♘", wp: "♙",
  bk: "♚", bq: "♛", br: "♜", bb: "♝", bn: "♞", bp: "♟",
};
const TYPE_NAMES: Record<string, string> = {
  q: "Queen", r: "Rook", b: "Bishop", n: "Knight",
};
const FILES = "abcdefgh";
const toSquare = (row: number, col: number) => `${FILES[col]}${8 - row}`;

function createEngine(state: ChessProps["gameState"]) {
  const engine = new ChessEngine();
  if (Array.isArray(state.moves)) {
    for (const uci of state.moves) {
      const move = engine.move({
        from: uci.slice(0, 2) as Square,
        to: uci.slice(2, 4) as Square,
        ...(uci[4] ? { promotion: uci[4] } : {}),
      });
      if (!move) throw new Error("Saved chess history contains an illegal move.");
    }
    return engine;
  }

  // Compatibility for games created before move history was persisted.
  // Their previous castling/en-passant history cannot be reconstructed safely.
  const rows = state.board.map((row) => {
    let empty = 0;
    let rank = "";
    for (const piece of row) {
      if (!piece) empty++;
      else {
        if (empty) rank += empty;
        empty = 0;
        const letter = ({ king: "k", queen: "q", rook: "r", bishop: "b", knight: "n", pawn: "p" } as const)[piece.type];
        rank += piece.color === "white" ? letter.toUpperCase() : letter;
      }
    }
    if (empty) rank += empty;
    return rank;
  }).join("/");
  engine.load(`${rows} ${state.currentPlayer === "black" ? "b" : "w"} - - 0 1`);
  return engine;
}

function serializeBoard(engine: ChessEngine): (ChessPiece | null)[][] {
  return engine.board().map((row) => row.map((piece) => piece ? ({
    type: ({ k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" } as const)[piece.type],
    color: piece.color === "w" ? "white" : "black",
  }) : null));
}

export const Chess = ({ gameState, isMyTurn, myColor, onMove, myId }: ChessProps) => {
  const { t } = useLanguage();
  const engine = useMemo(() => createEngine(gameState), [gameState.moves, gameState.board, gameState.currentPlayer]);
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<Move[]>([]);
  const [error, setError] = useState("");

  const turnColor = engine.turn() === "w" ? "white" : "black";
  const legalMoves = engine.moves({ verbose: true });
  const selectedMoves = selected ? legalMoves.filter((move) => move.from === selected) : [];
  const isCheck = engine.isCheck();
  const checkmated = engine.isCheckmate();
  const stalemate = engine.isStalemate();
  const insufficient = engine.isInsufficientMaterial();
  const repetitionClaim = engine.isThreefoldRepetition();
  const fiftyMoveClaim = engine.isDrawByFiftyMoves();
  const halfmoveClock = Number(engine.fen().split(" ")[4] ?? 0);
  const automaticDraw = stalemate || insufficient || halfmoveClock >= 150;
  const finished = checkmated || automaticDraw;
  const kingSquare = isCheck ? engine.board().flatMap((row, r) => row.map((piece, c) =>
    piece?.type === "k" && piece.color === engine.turn() ? toSquare(r, c) : null
  )).find(Boolean) : null;
  const history = engine.history();

  const submitMove = (move: Move) => {
    if (!isMyTurn || finished) return;
    // Rebuild from the complete persisted history so repetition and move counters remain exact.
    const moves = [...(gameState.moves ?? []), `${move.from}${move.to}${move.promotion ?? ""}`];
    try {
      const replay = new ChessEngine();
      for (const uci of moves) {
        replay.move({
          from: uci.slice(0, 2) as Square,
          to: uci.slice(2, 4) as Square,
          ...(uci[4] ? { promotion: uci[4] } : {}),
        });
      }
      const winner = replay.isCheckmate() ? myId : undefined;
      const draw = replay.isStalemate() || replay.isInsufficientMaterial();
      onMove({
        board: serializeBoard(replay),
        currentPlayer: replay.turn() === "w" ? "white" : "black",
        moves,
        fen: replay.fen(),
      }, winner, draw);
      setSelected(null);
      setPromotion([]);
      setError("");
    } catch {
      setError(t("Не удалось применить ход. Обновите партию.", "Could not apply the move. Refresh the game."));
    }
  };

  const clickSquare = (row: number, col: number) => {
    if (!isMyTurn || finished || promotion.length) return;
    const square = toSquare(row, col) as Square;
    const piece = engine.get(square);
    if (piece && piece.color === engine.turn()) {
      setSelected(square);
      setError("");
      return;
    }
    if (selected) {
      const candidates = selectedMoves.filter((move) => move.to === square);
      if (candidates.length > 1) setPromotion(candidates);
      else if (candidates.length === 1) submitMove(candidates[0]);
      else {
        setSelected(null);
        setError(t("Этот ход запрещён правилами шахмат.", "That move is not legal in chess."));
      }
    }
  };

  const claimDraw = () => {
    if (repetitionClaim || fiftyMoveClaim) onMove({
      board: gameState.board,
      currentPlayer: gameState.currentPlayer,
      moves: gameState.moves ?? [],
      fen: engine.fen(),
    }, undefined, true);
  };

  const status = checkmated
    ? t(`Мат! Победили ${turnColor === "white" ? "чёрные" : "белые"}.`, `Checkmate! ${turnColor === "white" ? "Black" : "White"} wins.`)
    : stalemate ? t("Пат — ничья.", "Stalemate — draw.")
    : insufficient ? t("Ничья: недостаточно материала для мата.", "Draw: insufficient mating material.")
    : halfmoveClock >= 150 ? t("Ничья по правилу 75 ходов.", "Draw by the 75-move rule.")
    : isCheck ? t(`Шах! Ход ${turnColor === "white" ? "белых" : "чёрных"}.`, `Check! ${turnColor} to move.`)
    : t(`Ход ${turnColor === "white" ? "белых" : "чёрных"}.`, `${turnColor} to move.`);

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="w-full flex items-center justify-between text-sm">
        <p className="text-muted-foreground">{t("Ваш цвет:", "Your color:")} <strong>{myColor === "white" ? t("Белые", "White") : t("Чёрные", "Black")}</strong></p>
        <p className={isCheck ? "font-bold text-destructive" : "text-muted-foreground"}>{status}</p>
      </div>

      <div className="grid grid-cols-8 w-full max-w-[min(88vw,480px)] aspect-square border-2 border-foreground/30 rounded-md overflow-hidden">
        {Array.from({ length: 64 }, (_, index) => {
          const displayRow = Math.floor(index / 8);
          const displayCol = index % 8;
          const row = myColor === "black" ? 7 - displayRow : displayRow;
          const col = myColor === "black" ? 7 - displayCol : displayCol;
          const square = toSquare(row, col) as Square;
          const piece = engine.get(square);
          const isLight = (row + col) % 2 === 1;
          const isSelected = selected === square;
          const isTarget = selectedMoves.some((move) => move.to === square);
          const isKingInCheck = kingSquare === square;
          return (
            <button
              type="button"
              key={square}
              aria-label={`${square} ${piece ? piece.color + " " + piece.type : "empty"}`}
              disabled={!isMyTurn || finished || !!promotion.length}
              onClick={() => clickSquare(row, col)}
              className={`relative flex items-center justify-center min-w-0 aspect-square text-[clamp(1.45rem,7vw,3.1rem)] leading-none
                ${isLight ? "bg-amber-100" : "bg-amber-700"}
                ${isSelected ? "ring-4 ring-inset ring-sky-500" : ""}
                ${isKingInCheck ? "bg-red-500/70" : ""}
                ${isTarget ? "after:absolute after:inset-[38%] after:rounded-full after:bg-green-700/70" : ""}
                ${isTarget && piece ? "ring-4 ring-inset ring-green-600" : ""}
                ${!isMyTurn || finished ? "cursor-default" : "cursor-pointer"}
              `}
            >
              {piece && <span className={piece.color === "w" ? "text-white drop-shadow-[0_1px_2px_#222]" : "text-slate-950 drop-shadow-[0_1px_1px_#fff]"}>{SYMBOLS[piece.color + piece.type]}</span>}
              {displayCol === 0 && <span className="absolute top-0.5 left-1 text-[9px] font-semibold text-black/60">{8 - row}</span>}
              {displayRow === 7 && <span className="absolute bottom-0 right-1 text-[9px] font-semibold text-black/60">{FILES[col]}</span>}
            </button>
          );
        })}
      </div>

      {promotion.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="text-sm">{t("Выберите превращение:", "Choose promotion:")}</span>
          {promotion.map((move) => (
            <button key={move.promotion} type="button" onClick={() => submitMove(move)} className="rounded-md border px-3 py-2 hover:bg-accent">
              {t(({ q: "Ферзь", r: "Ладья", b: "Слон", n: "Конь" } as Record<string,string>)[move.promotion ?? "q"], TYPE_NAMES[move.promotion ?? "q"])}
            </button>
          ))}
          <button type="button" className="text-sm underline" onClick={() => setPromotion([])}>{t("Отмена", "Cancel")}</button>
        </div>
      )}

      {(repetitionClaim || fiftyMoveClaim) && !finished && (
        <button type="button" onClick={claimDraw} disabled={!isMyTurn} className="rounded-md border px-3 py-2 text-sm disabled:opacity-50">
          {t("Заявить ничью", "Claim draw")} ({repetitionClaim ? t("трёхкратное повторение", "threefold repetition") : t("правило 50 ходов", "50-move rule")})
        </button>
      )}

      <div className="w-full max-w-[480px] rounded-md bg-muted/50 p-3">
        <p className="text-xs font-semibold text-muted-foreground mb-2">{t("История ходов", "Move history")}</p>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
          {history.length ? history.map((san, index) => (
            <span key={index} className="whitespace-nowrap">{index % 2 === 0 ? `${Math.floor(index / 2) + 1}.` : ""} {san}</span>
          )) : <span className="text-muted-foreground">{t("Партия ещё не началась", "No moves yet")}</span>}
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {finished && <p className="font-bold text-center">{status}</p>}
    </div>
  );
};
