// TurtlePanda Abacus Trainer — Obsidian plugin source (TypeScript).
// Bundled to main.js by esbuild (see esbuild.config.mjs). Fully offline; no network calls.
import { ItemView, Notice, Plugin, WorkspaceLeaf } from "obsidian";

const RODS = 13;
const VIEW_TYPE = "turtlepanda-abacus-view";

interface Rod {
	upper: boolean;
	lower: number;
}

type BoardState = Rod[];
type Operator = "+" | "-" | "×" | "÷";

interface Drill {
	a: number;
	op: Operator;
	b: number;
	ans: number;
	level: number;
}

interface Level {
	name: string;
	gen: (rng: () => number) => [number, Operator, number];
}

function emptyState(): BoardState {
	return Array.from({ length: RODS }, () => ({ upper: false, lower: 0 }));
}

function rodValue(rod: Rod): number {
	return (rod.upper ? 5 : 0) + rod.lower;
}

function stateValue(state: BoardState): number {
	return state.reduce(
		(sum, rod, i) => sum + rodValue(rod) * Math.pow(10, state.length - 1 - i),
		0,
	);
}

function setValue(_state: BoardState, n: number): BoardState {
	const out = emptyState();
	let x = Math.max(0, Math.floor(n));
	for (let i = RODS - 1; i >= 0 && x > 0; i--) {
		const digit = x % 10;
		out[i] = { upper: digit >= 5, lower: digit % 5 };
		x = Math.floor(x / 10);
	}
	return out;
}

function toggleUpper(state: BoardState, index: number): BoardState {
	const out = state.map((rod) => ({ ...rod }));
	const rod = out[index];
	if (rod) rod.upper = !rod.upper;
	return out;
}

function setLower(state: BoardState, index: number, n: number): BoardState {
	const out = state.map((rod) => ({ ...rod }));
	const rod = out[index];
	if (rod) rod.lower = Math.max(0, Math.min(4, n));
	return out;
}

function randomInt(rng: () => number, min: number, max: number): number {
	return min + Math.floor(rng() * (max - min + 1));
}

const LEVELS: Level[] = [
	{ name: "Level 1 · Add 1-digit", gen: (r) => [randomInt(r, 2, 9), "+", randomInt(r, 2, 9)] },
	{
		name: "Level 2 · Subtract 1-digit",
		gen: (r) => {
			const a = randomInt(r, 5, 18);
			const b = randomInt(r, 2, 9);
			return [a, "-", Math.min(b, a)];
		},
	},
	{ name: "Level 3 · Add 2-digit", gen: (r) => [randomInt(r, 11, 89), "+", randomInt(r, 11, 89)] },
	{
		name: "Level 4 · Subtract 2-digit",
		gen: (r) => {
			const a = randomInt(r, 30, 99);
			return [a, "-", randomInt(r, 11, a - 1)];
		},
	},
	{ name: "Level 5 · Multiply 1×1", gen: (r) => [randomInt(r, 3, 9), "×", randomInt(r, 3, 9)] },
	{ name: "Level 6 · Multiply 2×1", gen: (r) => [randomInt(r, 12, 89), "×", randomInt(r, 3, 9)] },
	{
		name: "Level 7 · Divide",
		gen: (r) => {
			const b = randomInt(r, 3, 9);
			const q = randomInt(r, 3, 12);
			return [b * q, "÷", b];
		},
	},
	{
		name: "Level 8 · Mixed timed",
		gen: (r) => {
			const level = LEVELS[randomInt(r, 0, 6)];
			return level ? level.gen(r) : [2, "+", 2];
		},
	},
];

function answer(a: number, op: Operator, b: number): number {
	if (op === "+") return a + b;
	if (op === "-") return a - b;
	if (op === "×") return a * b;
	return Math.round(a / b);
}

function drill(level: number, rng: () => number = Math.random): Drill {
	const selected = LEVELS[level] ?? LEVELS[0];
	const [a, op, b]: [number, Operator, number] = selected
		? selected.gen(rng)
		: [2, "+", 2];
	return { a, op, b, ans: answer(a, op, b), level };
}

function flashSeq(n: number, rng: () => number = Math.random): number[] {
	return Array.from({ length: n }, () => randomInt(rng, 2, 9));
}

class AbacusView extends ItemView {
	private state: BoardState = emptyState();
	private score = 0;
	private asked = 0;
	private start = 0;
	private current: Drill | null = null;
	private timer: number | null = null;
	private boardEl: HTMLElement | null = null;
	private valueEl: HTMLElement | null = null;
	private questionEl: HTMLElement | null = null;
	private answerInput: HTMLInputElement | null = null;
	private levelSelect: HTMLSelectElement | null = null;

	constructor(leaf: WorkspaceLeaf) {
		super(leaf);
	}

	getViewType(): string {
		return VIEW_TYPE;
	}

	getDisplayText(): string {
		return "TurtlePanda Abacus Trainer";
	}

	getIcon(): string {
		return "calculator";
	}

	async onOpen(): Promise<void> {
		this.state = emptyState();
		this.score = 0;
		this.asked = 0;
		this.start = Date.now();
		this.current = null;

		const container = this.contentEl;
		container.empty();
		container.addClass("abacus-view");
		container.createEl("p", {
			text: "Click beads: upper bead = 5, each lower bead = 1. Offline practice for mental-math speed — no exam or admission guarantee.",
		});
		this.boardEl = container.createDiv({ cls: "abacus-board" });
		this.valueEl = container.createEl("p", { cls: "abacus-value" });

		const boardRow = container.createDiv({ cls: "abacus-row" });
		const clearButton = boardRow.createEl("button", { text: "Clear" });
		this.registerDomEvent(clearButton, "click", () => {
			this.state = emptyState();
			this.draw();
		});
		const demoButton = boardRow.createEl("button", { text: "Set 12345" });
		this.registerDomEvent(demoButton, "click", () => {
			this.state = setValue(this.state, 12345);
			this.draw();
		});

		this.levelSelect = container.createEl("select");
		LEVELS.forEach((level, i) => {
			this.levelSelect?.createEl("option", { text: level.name, value: String(i) });
		});
		this.questionEl = container.createEl("p", {
			cls: "abacus-q",
			text: "Pick a level, then start a new drill.",
		});
		this.answerInput = container.createEl("input", { type: "number" });
		this.answerInput.placeholder = "Your answer";

		const drillRow = container.createDiv({ cls: "abacus-row" });
		const newButton = drillRow.createEl("button", { text: "New drill" });
		this.registerDomEvent(newButton, "click", () => this.newDrill());
		const checkButton = drillRow.createEl("button", { text: "Check" });
		this.registerDomEvent(checkButton, "click", () => this.checkAnswer());
		const flashButton = drillRow.createEl("button", { text: "Flash anzan" });
		this.registerDomEvent(flashButton, "click", () => this.flash());

		this.draw();
	}

	async onClose(): Promise<void> {
		if (this.timer !== null) window.clearTimeout(this.timer);
		this.timer = null;
	}

	private newDrill(): void {
		this.current = drill(Number(this.levelSelect?.value ?? 0));
		this.questionEl?.setText(`${this.current.a} ${this.current.op} ${this.current.b} = ?`);
		if (this.answerInput) this.answerInput.value = "";
	}

	private checkAnswer(): void {
		if (!this.current) {
			new Notice("Start a drill first.");
			return;
		}
		this.asked++;
		const correct = Number(this.answerInput?.value ?? "") === this.current.ans;
		if (correct) this.score++;
		const secs = Math.round((Date.now() - this.start) / 1000);
		this.questionEl?.setText(
			correct
				? `Correct! Score ${this.score}/${this.asked} · ${secs}s`
				: `Not quite — answer ${this.current.ans}. Score ${this.score}/${this.asked} · ${secs}s`,
		);
		this.current = null;
	}

	private flash(): void {
		const seq = flashSeq(3);
		let index = 0;
		this.questionEl?.setText("Watch…");
		const tick = (): void => {
			const value = seq[index];
			if (value !== undefined) {
				this.state = setValue(this.state, value);
				this.draw();
				this.questionEl?.setText(`Flash ${index + 1}: ${value}`);
				index++;
				this.timer = window.setTimeout(tick, 900);
			} else {
				this.state = emptyState();
				this.draw();
				const first = seq[0] ?? 0;
				const rest = (seq[1] ?? 0) + (seq[2] ?? 0);
				this.current = {
					a: first,
					op: "+",
					b: rest,
					ans: seq.reduce((sum, n) => sum + n, 0),
					level: 0,
				};
				this.questionEl?.setText(`Flash anzan: ${seq.join(" + ")} = ?`);
			}
		};
		tick();
	}

	private draw(): void {
		if (!this.boardEl || !this.valueEl) return;
		this.boardEl.empty();
		this.state.forEach((rod, i) => {
			const column = this.boardEl?.createDiv({ cls: "abacus-rod" });
			if (!column) return;
			const upper = column.createEl("button", {
				cls: "abacus-bead" + (rod.upper ? " on" : ""),
				text: "●",
			});
			this.registerDomEvent(upper, "click", () => {
				this.state = toggleUpper(this.state, i);
				this.draw();
			});
			column.createDiv({ cls: "abacus-bar" });
			for (let k = 1; k <= 4; k++) {
				const bead = column.createEl("button", {
					cls: "abacus-bead" + (rod.lower >= k ? " on" : ""),
					text: "●",
				});
				this.registerDomEvent(bead, "click", () => {
					this.state = setLower(this.state, i, rod.lower === k ? k - 1 : k);
					this.draw();
				});
			}
		});
		this.valueEl.setText(`Value: ${stateValue(this.state)}`);
	}
}

export default class AbacusPlugin extends Plugin {
	async onload(): Promise<void> {
		this.registerView(VIEW_TYPE, (leaf) => new AbacusView(leaf));
		this.addRibbonIcon("calculator", "Open TurtlePanda Abacus Trainer", () => {
			void this.activateView();
		});
		this.addCommand({
			id: "open-trainer",
			name: "Open trainer",
			callback: () => {
				void this.activateView();
			},
		});
	}

	private async activateView(): Promise<void> {
		const { workspace } = this.app;
		let leaf: WorkspaceLeaf | null = workspace.getLeavesOfType(VIEW_TYPE)[0] ?? null;
		if (!leaf) {
			leaf = workspace.getRightLeaf(false);
			if (!leaf) return;
			await leaf.setViewState({ type: VIEW_TYPE, active: true });
		}
		await workspace.revealLeaf(leaf);
	}
}

export const _engine = {
	emptyState,
	stateValue,
	setValue,
	toggleUpper,
	setLower,
	drill,
	flashSeq,
	LEVELS,
	answer,
};
