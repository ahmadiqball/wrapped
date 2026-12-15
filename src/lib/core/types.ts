import type { Component } from 'svelte';

export type SourceId = 'goodreads' | 'strava' | 'letterboxd';

/** Props every card component receives. */
export interface CardProps<Stats> {
	stats: Stats;
	year: number;
}

export interface CardDef<Stats> {
	/** Stable id, also used in exported file names. */
	id: string;
	component: Component<CardProps<Stats>>;
	/** Return true to leave the card out of the deck (e.g. no 5-star books). */
	skip?(stats: Stats): boolean;
}

/** A see-through picture to lay over your own photo in Instagram, saved from its card. */
export interface StickerDef<Stats> {
	id: string;
	/** The card whose Save menu offers it. */
	card: string;
	/** Shown when a card offers more than one, e.g. "Longest run". */
	name: string;
	component: Component<{ stats: Stats; pick?: number }>;
	/** For a sticker made several times: which one this is, from 0. */
	pick?: number;
	skip?(stats: Stats): boolean;
}

/** How a source dresses the shared card frame. */
export interface SourceTheme {
	/** Class put on the card root; the source's theme.css hangs its CSS variables off it. */
	className: string;
	/** The source mark drawn on every card, next to the year. */
	mark: Component;
	/**
	 * Where the mark and year go: their own band at the top (default), or folded into the
	 * small credit line at the bottom, which leaves the top of the card to the content.
	 * 'line' puts them in one quiet line: mark and year left, site address right.
	 */
	band?: 'top' | 'bottom' | 'line';
}

export interface WrapSource<Rec, Stats> {
	id: SourceId;
	name: string;
	/** File input accept, e.g. '.csv' or '.zip'. */
	accept: string;
	parse(file: File): Promise<Rec[]>;
	compute(records: Rec[], year: number): Stats;
	/** Optional async extras after compute, e.g. fetching and inlining cover images. */
	/**
	 * Optional slow step after compute (e.g. fetching covers). `onProgress` gets the stats so
	 * far with each step, so cards can fill in as results arrive instead of all at the end.
	 */
	enrich?(
		stats: Stats,
		onProgress?: (done: number, total: number, partial: Stats) => void
	): Promise<Stats>;
	cards: CardDef<Stats>[];
	stickers?: StickerDef<Stats>[];
	theme: SourceTheme;
}

/** Everything the viewer and exporter need to draw a deck. */
export interface Deck<Stats> {
	slug: string;
	year: number;
	stats: Stats;
	cards: CardDef<Stats>[];
	/** See-through versions of some cards, offered in their Save menu. */
	stickers?: StickerDef<Stats>[];
	theme: SourceTheme;
}
