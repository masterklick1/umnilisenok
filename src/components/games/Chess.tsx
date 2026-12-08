import { useLanguage } from "@/contexts/LanguageContext";
import { useMemo, useState } from "react";
import { Chess as ChessEngine, type Square, type Move } from "chess.js";
import { AlertCircle, Check, Clock3, Crown, Flag, RotateCcw, Swords } from "lucide-react";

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
const TYPE_NAMES: Record<string, string> = { q: "Queen", r: "Rook", b: "Bishop", n: "Knight" };
const PROMOTION_NAMES: Record<string, [string, string]> = {
  q: ["Ферзь", "Queen"], r: ["Ладья", "Rook"], b: ["Слон", "Bishop"], n: ["Конь", "Knight"],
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
  const moveNumber = Math.floor(history.length / 2) + 1;
  const myTurnColor = myColor === "white" ? "w" : "b";
  const opponentColor = myColor === "white" ? "b" : "w";

  const submitMove = (move: Move) => {
    if (!isMyTurn || finished) return;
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
      const replayHalfmove = Number(replay.fen().split(" ")[4] ?? 0);
      const draw = replay.isStalemate() || replay.isInsufficientMaterial() || replayHalfmove >= 150;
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
    ? t("Мат! Партия окончена.", "Checkmate! Game over.")
    : stalemate ? t("Пат — ничья.", "Stalemate — draw.")
    : insufficient ? t("Ничья: недостаточно фигур.", "Draw: insufficient material.")
    : halfmoveClock >= 150 ? t("Ничья по правилу 75 ходов.", "Draw by the 75-move rule.")
    : isCheck ? t("Шах! Король под угрозой.", "Check! The king is under attack.")
    : isMyTurn ? t("Ваш ход", "Your move") : t("Ожидаем ход соперника", "Waiting for opponent");

  const playerCard = (color: "w" | "b", isYou: boolean) => {
    const active = !finished && engine.turn() === color;
    return (
      <div className={`flex min-w-0 flex-1 items-center gap-3 rounded-2xl border p-3 transition-all ${active ? "border-emerald-500/60 bg-emerald-500/10 shadow-sm" : "border-border/70 bg-card"}`}>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-2xl ${color === "w" ? "bg-stone-100 text-stone-800" : "bg-slate-800 text-white"}`}>
          {color === "w" ? "♔" : "♚"}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{isYou ? t("Вы", "You") : t("Соперник", "Opponent")}</p>
          <p className="text-xs text-muted-foreground">{color === "w" ? t("Белые", "White") : t("Чёрные", "Black")}</p>
        </div>
        {active && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.12)]" />}
      </div>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">{t("Шахматная партия", "Chess match")}</p>
          <p className="mt-1 text-lg font-bold tracking-tight">{t("Ход", "Move")} {moveNumber}</p>
        </div>
        <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${finished ? "bg-muted text-muted-foreground" : isCheck ? "bg-red-500/10 text-red-600" : isMyTurn ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground"}`}>
          {isCheck ? <AlertCircle className="h-3.5 w-3.5" /> : finished ? <Flag className="h-3.5 w-3.5" /> : <Clock3 className="h-3.5 w-3.5" />}
          {status}
        </div>
      </div>

      <div className="flex gap-2">
        {playerCard(opponentColor, false)}
        {playerCard(myTurnColor, true)}
      </div>

      <div className="rounded-[22px] border border-border/70 bg-card p-2 shadow-lg shadow-black/5 sm:p-3">
        <div className="mb-2 flex items-center justify-between px-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          <span>{myColor === "white" ? "♟  " + t("Белые снизу", "White at bottom") : "♟  " + t("Чёрные снизу", "Black at bottom")}</span>
          <span>{t("Коснитесь фигуры", "Tap a piece")}</span>
        </div>
        <div className="grid aspect-square w-full grid-cols-8 overflow-hidden rounded-xl border border-black/15 shadow-inner">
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
                className={`relative flex aspect-square min-w-0 items-center justify-center text-[clamp(1.55rem,8vw,3.35rem)] leading-none transition-colors duration-100
                  ${isLight ? "bg-[#eeeed2]" : "bg-[#769656]"}
                  ${isSelected ? "z-10 bg-[#f6f669] ring-4 ring-inset ring-amber-400" : ""}
                  ${isKingInCheck ? "z-10 bg-red-500/80 ring-4 ring-inset ring-red-300" : ""}
                  ${isTarget && !piece ? "after:absolute after:h-[28%] after:w-[28%] after:rounded-full after:bg-black/25" : ""}
                  ${isTarget && piece ? "z-10 ring-4 ring-inset ring-red-500/75" : ""}
                  ${!isMyTurn || finished ? "cursor-default" : "cursor-pointer active:brightness-95"}
                `}
              >
                {piece && <span className={`relative z-[1] select-none ${piece.color === "w" ? "text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)]" : "text-[#17211a] drop-shadow-[0_1px_1px_rgba(255,255,255,0.45)]"}`}>{SYMBOLS[piece.color + piece.type]}</span>}
                {displayCol === 0 && <span className={`absolute left-1 top-0.5 z-[2] text-[9px] font-bold ${isLight ? "text-[#769656]" : "text-[#eeeed2]"}`}>{8 - row}</span>}
                {displayRow === 7 && <span className={`absolute bottom-0 right-1 z-[2] text-[9px] font-bold ${isLight ? "text-[#769656]" : "text-[#eeeed2]"}`}>{FILES[col]}</span>}
                {isSelected && <span className="absolute inset-0 border-2 border-amber-500/80" />}
              </button>
            );
          })}
        </div>
      </div>

      {isCheck && !finished && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-600">
          <Swords className="h-4 w-4 shrink-0" />{t("Ваш король под шахом — необходимо защититься.", "Your king is in check — you must respond.")}
        </div>
      )}

      {promotion.length > 0 && (
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
          <p className="mb-3 text-sm font-semibold">{t("Выберите фигуру для превращения пешки", "Choose a piece for pawn promotion")}</p>
          <div className="grid grid-cols-4 gap-2">
            {promotion.map((move) => (
              <button key={move.promotion} type="button" onClick={() => submitMove(move)} className="flex flex-col items-center gap-1 rounded-xl border bg-card p-3 text-2xl transition-colors hover:border-primary hover:bg-accent">
                {SYMBOLS[(engine.turn() === "w" ? "w" : "b") + (move.promotion ?? "q")]}
                <span className="text-[11px] font-medium">{t(...(PROMOTION_NAMES[move.promotion ?? "q"]))}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setPromotion([])} className="mt-3 w-full text-xs text-muted-foreground underline">{t("Отмена", "Cancel")}</button>
        </div>
      )}

      {(repetitionClaim || fiftyMoveClaim) && !finished && (
        <button type="button" onClick={claimDraw} disabled={!isMyTurn} className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-accent disabled:opacity-50">
          <Flag className="h-4 w-4" />{t("Заявить ничью", "Claim draw")} · {repetitionClaim ? t("трёхкратное повторение", "threefold repetition") : t("правило 50 ходов", "50-move rule")}
        </button>
      )}

      <div className="rounded-2xl border border-border/70 bg-card p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("История партии", "Move history")}</p>
          <span className="text-xs tabular-nums text-muted-foreground">{history.length} {t("ходов", "plies")}</span>
        </div>
        {history.length ? (
          <div className="grid max-h-36 grid-cols-[36px_1fr_1fr] gap-x-2 gap-y-1 overflow-y-auto text-sm">
            {Array.from({ length: Math.ceil(history.length / 2) }, (_, index) => (
              <>
                <span key={`n-${index}`} className="py-1 text-xs text-muted-foreground">{index + 1}.</span>
                <span key={`w-${index}`} className={`rounded-md px-2 py-1 ${index * 2 === history.length - 1 ? "bg-primary/10 font-semibold" : "text-foreground"}`}>{history[index * 2]}</span>
                <span key={`b-${index}`} className={`rounded-md px-2 py-1 ${index * 2 + 1 === history.length - 1 ? "bg-primary/10 font-semibold" : "text-foreground"}`}>{history[index * 2 + 1] ?? "—"}</span>
              </>
            ))}
          </div>
        ) : (
          <p className="py-3 text-center text-sm text-muted-foreground">{t("Сделайте первый ход, чтобы начать партию", "Make the first move to start the game")}</p>
        )}
      </div>

      {error && <p role="alert" className="flex items-center gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"><AlertCircle className="h-4 w-4" />{error}</p>}
      {finished && <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-center"><Crown className="mx-auto mb-1 h-6 w-6 text-emerald-600" /><p className="font-bold">{status}</p></div>}
    </div>
  );
};
