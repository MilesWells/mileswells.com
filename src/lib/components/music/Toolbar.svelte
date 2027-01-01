<script lang="ts">
	import { onDestroy } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { GROUPINGS, toPath, type Address, type Grouping } from '$lib/music/browse';
	import SearchIcon from '../icons/SearchIcon.svelte';
	import Choice from './Choice.svelte';
	import MotionSwitch from './MotionSwitch.svelte';

	let { address, hasOpenCrate }: { address: Address; hasOpenCrate: boolean } = $props();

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

	const FM_MEGAHERTZ = [88, 90, 92, 94, 96, 98, 100, 102, 104, 106, 108];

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
		<label class="dial">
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

			<span class="scale" aria-hidden="true">
				{#each FM_MEGAHERTZ as megahertz (megahertz)}
					<span>{megahertz}</span>
				{/each}
			</span>
		</label>

		<Choice
			label="Group by"
			options={GROUPINGS.map((grouping) => ({
				name: GROUPING_NAMES[grouping],
				href: linkTo({ grouping, crateId: null }),
				isCurrent: grouping === address.grouping
			}))}
		/>

		<Choice
			label="Format"
			options={FORMATS.map(({ name, format }) => ({
				name,
				href: linkTo({ format }),
				isCurrent: format === address.format
			}))}
		/>

		<Choice
			label="Only records with"
			options={[
				{
					name: 'Notes',
					href: linkTo({ hasNote: !address.hasNote }),
					isCurrent: address.hasNote
				}
			]}
		/>

		<div class="crate-controls" inert={!hasOpenCrate}>
			<Choice
				label="Layout"
				options={LAYOUTS.map(({ name, layout }) => ({
					name,
					href: linkTo({ layout }),
					isCurrent: layout === address.layout
				}))}
			/>
		</div>
	</search>

	<MotionSwitch />
</div>

<style>
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.1rem;
		align-items: end;
		font-size: 0.8rem;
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
		height: 3.6rem;
		padding: 0 1.2rem;
		overflow: hidden;
		border: 2px solid var(--dial-glass-edge);
		border-radius: 3px;
		background: var(--dial-glass);
		box-shadow: var(--dial-glass-shadow);
		color: var(--dial-text);
		cursor: text;
	}

	.dial:focus-within {
		outline: 2px solid #12308f;
		outline-offset: 2px;
	}

	.scale {
		position: relative;
		display: flex;
		flex: 1.8;
		justify-content: space-between;
		padding-bottom: 1rem;
		font: 400 2rem/0.8 var(--font-dial-numbers);
		letter-spacing: 0.04em;
		text-shadow: var(--dial-text-glow);
	}

	.scale span {
		width: 2rem;
		text-align: center;
	}

	.scale::before,
	.scale::after {
		content: '';
		position: absolute;
	}

	.scale::before {
		--wide-enough-to-always-fill-a-pixel: 1.02px;
		--room-past-end-ticks: 2px;
		--tick-start: var(--room-past-end-ticks);
		--tick-end: calc(var(--tick-start) + var(--wide-enough-to-always-fill-a-pixel));
		--megahertz: calc((100% - var(--tick-end) - var(--room-past-end-ticks)) / 20);
		inset: auto calc(1rem - var(--room-past-end-ticks)) 0;
		height: 0.7rem;
		border-bottom: 2px solid;
		background:
			repeating-linear-gradient(
				90deg,
				currentColor var(--tick-start) var(--tick-end),
				transparent var(--tick-end) calc(var(--tick-start) + var(--megahertz))
			),
			repeating-linear-gradient(
					90deg,
					currentColor var(--tick-start) var(--tick-end),
					transparent var(--tick-end) calc(var(--tick-start) + var(--megahertz) / 5)
				)
				bottom / 100% 40% no-repeat;
		filter: drop-shadow(0 0 4px var(--color-cyan));
	}

	@media (resolution < 1dppx) {
		.scale::before {
			--wide-enough-to-always-fill-a-pixel: 2px;
		}
	}

	.scale::after {
		inset: -0.5rem auto -0.5rem 15%;
		width: 2px;
		background: #ff5b45;
		box-shadow: 0 0 7px #ff5b45;
		transition: left 0.7s cubic-bezier(0.3, 1.2, 0.4, 1);
	}

	.dial:focus-within .scale::after {
		left: 72%;
	}

	input {
		flex: 1;
		--room-for-glow: 0.6rem;
		min-width: 0;
		margin-left: calc(-1 * var(--room-for-glow));
		padding: 0;
		border: 0;
		outline: none;
		background: none;
		color: var(--color-ice);
		font: 400 0.85rem/2.9 var(--font-dial-text);
		text-indent: var(--room-for-glow);
		text-overflow: ellipsis;
		text-shadow: var(--dial-text-glow);
	}

	input::placeholder {
		color: var(--dial-text);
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

	@media (max-width: 900px) {
		.toolbar {
			column-gap: 0.4rem;
		}

		.crate-controls {
			gap: 0.4rem;
		}
	}

	@media (max-width: 700px) {
		.toolbar {
			gap: 0.4rem 0.3rem;
			font-size: 0.75rem;
		}
	}

	@media (max-width: 640px) {
		.dial {
			height: 3.1rem;
			padding: 0 0.8rem 0.7rem;
		}

		input {
			--smallest-size-ios-does-not-zoom: 1rem;
			font-size: var(--smallest-size-ios-does-not-zoom);
		}

		.scale {
			position: absolute;
			inset: auto 0 0.2rem;
			height: 0.7rem;
			padding: 0;
		}

		.scale span {
			display: none;
		}

		.scale::after {
			inset-block: -0.2rem;
		}
	}
</style>
