/** One number with its label, in a card's block of words. */
export interface Fact {
	label: string;
	value: string;
	/** Starts a new row of numbers. */
	first?: boolean;
}
