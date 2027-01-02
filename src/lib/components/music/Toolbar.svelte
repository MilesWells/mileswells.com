<script lang="ts">
	import { onDestroy } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { GROUPINGS, toPath, type Address, type Counts, type Grouping } from '$lib/music/browse';
	import SearchIcon from '../icons/SearchIcon.svelte';
	import CountReadout from './CountReadout.svelte';
	import MotionSwitch from './MotionSwitch.svelte';
	import NotesSwitch from './NotesSwitch.svelte';
	import SelectorKnob from './SelectorKnob.svelte';
	import SoundSwitch from './SoundSwitch.svelte';
	import TunerScale from './TunerScale.svelte';

	type Props = { address: Address; counts: Counts; hasOpenCrate: boolean };
	let { address, counts, hasOpenCrate }: Props = $props();

	const GROUPING_NAMES: Record<Grouping, string> = {
		genre: 'Genre',
		artist: 'Artist',
		decade: 'Decade'
	};

	const FORMATS = [
		{ name: 'All', format: null },
		{ name: 'Vinyl', format: 'vinyl' },
		{ name: 'CD', format: 'cd' }
	] as const;

	const LAYOUTS = [
		{ name: 'Crate', layout: 'bin' },
		{ name: 'Grid', layout: 'grid' }
	] as const;

	const TYPING_PAUSE = 250;

	const linkTo = (changes: Partial<Address>) => resolve(toPath({ ...address, ...changes }));

	const showSearchUnlessTyping = (input: HTMLInputElement) => {
		const { search } = address;
		if (document.activeElement !== input) input.value = search;
	};

	let typingTimer: ReturnType<typeof setTimeout> | undefined;
	const dropPendingSearch = () => clearTimeout(typingTimer);
	onDestroy(dropPendingSearch);

	function searchFor(search: string) {
		dropPendingSearch();
		if (search === address.search) return;
		const isNewSearch = address.search === '';
		void goto(linkTo({ search }), {
			replaceState: !isNewSearch,
			keepFocus: true,
			noScroll: true
		});
	}

	function searchAfterTypingPause() {
		dropPendingSearch();
		typingTimer = setTimeout(() => searchFor(searchField.value), TYPING_PAUSE);
	}

	let searchField: HTMLInputElement;
	afterNavigate(({ type }) => {
		if (type === 'popstate') {
			dropPendingSearch();
			searchField.value = address.search;
		}
		const wasTypedBeforeScriptRan =
			document.activeElement === searchField && searchField.value !== '';
		if (type === 'enter' && wasTypedBeforeScriptRan) searchFor(searchField.value);
	});
</script>

<div class="toolbar">
	<search>
		<div class="dial">
			<label>
				<SearchIcon />

				<input
					type="search"
					placeholder="Search artist, album, style"
					aria-label="Search the collection"
					bind:this={searchField}
					{@attach showSearchUnlessTyping}
					oninput={searchAfterTypingPause}
					onchange={(event) => searchFor(event.currentTarget.value)}
				/>
			</label>

			<TunerScale grouping={address.grouping} />

			<CountReadout {counts} />
		</div>

		<SelectorKnob
			label="Group by"
			options={GROUPINGS.map((grouping) => ({
				name: GROUPING_NAMES[grouping],
				href: linkTo({ grouping, crateId: null }),
				isCurrent: grouping === address.grouping
			}))}
		/>

		<SelectorKnob
			label="Format"
			options={FORMATS.map(({ name, format }) => ({
				name,
				href: linkTo({ format }),
				isCurrent: format === address.format
			}))}
		/>

		<NotesSwitch href={linkTo({ hasNote: !address.hasNote })} isOn={address.hasNote} />

		<div class="crate-controls" inert={!hasOpenCrate}>
			<SelectorKnob
				label="Layout"
				options={LAYOUTS.map(({ name, layout }) => ({
					name,
					href: linkTo({ layout }),
					isCurrent: layout === address.layout
				}))}
			/>
		</div>
	</search>

	<SoundSwitch />

	<MotionSwitch />
</div>

<style>
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.1rem;
		align-items: end;
		font: 400 0.72rem/1.25 var(--font-dial-text);
	}

	search {
		display: contents;
	}

	.dial {
		position: relative;
		display: flex;
		flex: 1 0 100%;
		gap: 0.7rem;
		align-items: center;
		height: 5.1rem;
		padding: 0 1.2rem;
		overflow: hidden;
		border: 2px solid var(--dial-glass-edge);
		border-radius: 3px;
		background: var(--dial-glass);
		box-shadow:
			inset 0 2px 5px #000,
			0 1px 0 rgb(255 255 255 / 0.7);
		color: var(--cutout);
		isolation: isolate;
	}

	.dial::after {
		--lamp: 13% 120%;
		--search-end: 36%;
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
		background:
			radial-gradient(16% 150% at 14% 50%, var(--backlight-bright), transparent),
			linear-gradient(
				90deg,
				var(--backlight-dimmest-for-text) var(--search-end),
				transparent calc(var(--search-end) + 6%)
			),
			radial-gradient(var(--lamp) at 47% 50%, var(--backlight-bright), transparent),
			radial-gradient(var(--lamp) at 69% 50%, var(--backlight-bright), transparent),
			radial-gradient(var(--lamp) at 91% 50%, var(--backlight-bright), transparent),
			var(--backlight-between-lamps);
		mix-blend-mode: multiply;
		pointer-events: none;
	}

	label {
		display: flex;
		flex: 1;
		gap: 0.7rem;
		align-items: center;
		align-self: stretch;
		cursor: text;
	}

	.dial:has(input:focus) {
		outline: 2px solid var(--focus-on-metal);
		outline-offset: 2px;
	}

	input {
		flex: 1;
		min-width: min(17.5em, 100% - 2rem);
		padding: 0;
		border: 0;
		outline: none;
		background: none;
		color: inherit;
		font: 400 clamp(1rem, 1.6vw, 1.3rem) / 2.4 var(--font-dial-text);
		text-overflow: ellipsis;
	}

	input::placeholder {
		color: inherit;
		opacity: 1;
	}

	.crate-controls {
		display: flex;
		gap: 0.6rem;
		align-items: end;
		margin-left: auto;
	}

	.crate-controls[inert] {
		visibility: hidden;
	}

	@media (max-width: 1100px) {
		.dial::after {
			--search-end: 60%;
		}
	}

	@media (max-width: 820px) {
		.dial {
			height: 3.6rem;
			padding: 0 0.8rem 1rem;
		}

		.dial::after {
			background:
				radial-gradient(45% 90% at 40% 35%, var(--backlight-bright), transparent),
				linear-gradient(var(--backlight-dimmest-for-text) 65%, var(--backlight-between-lamps) 90%);
		}
	}

	@media (max-width: 900px) {
		.toolbar {
			--switch-side: 0.95rem;
			column-gap: 0.4rem;
		}

		.crate-controls {
			gap: 0.4rem;
		}
	}

	@media (420px <= width <= 800px) {
		search::after {
			content: '';
			flex-basis: 100%;
		}

		.crate-controls,
		.toolbar > :global(button) {
			order: 1;
		}
	}

	@media (max-width: 700px) {
		.toolbar {
			--switch-side: 1.3rem;
			gap: 0.4rem 0.3rem;
			font: 400 0.75rem/1.25 var(--font-sans);
		}
	}

	@media (max-width: 374px) {
		.toolbar {
			--switch-side: 0.8rem;
			column-gap: 0.1rem;
		}
	}
</style>
