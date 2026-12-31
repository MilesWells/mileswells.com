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
		goto(linkTo({ search }), {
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
			<a href={linkTo({ crateId: null, search: '' })}>All crates</a>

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
		color: var(--color-azure);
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
		font: 500 0.95rem/1 var(--font-display);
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
		--megahertz: calc((100% - 1px) / 20);
		inset: auto 1rem 0;
		height: 0.7rem;
		border-bottom: 2px solid;
		background:
			repeating-linear-gradient(90deg, currentColor 0 1px, transparent 1px var(--megahertz)),
			repeating-linear-gradient(
					90deg,
					currentColor 0 1px,
					transparent 1px calc(var(--megahertz) / 5)
				)
				bottom / 100% 40% no-repeat;
		filter: drop-shadow(0 0 4px var(--color-azure));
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
		min-width: 0;
		padding: 0.6rem 0;
		border: 0;
		outline: none;
		background: none;
		color: var(--color-ice);
		font: inherit;
		font-size: 1rem;
		text-shadow: var(--dial-text-glow);
	}

	input::placeholder {
		color: var(--color-azure);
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

	.crate-controls > a {
		display: grid;
		justify-items: center;
		gap: 0.3rem;
		padding-bottom: 0.2rem;
		color: inherit;
		line-height: 1.25;
		text-decoration: none;
		white-space: nowrap;
	}

	.crate-controls > a::after {
		content: '←' / '';
		display: grid;
		place-items: center;
		width: 1.6rem;
		height: 1.6rem;
		border-radius: 50%;
		background: var(--spun-metal);
		box-shadow: var(--button-up-shadow);
		font-size: 0.9rem;
		font-weight: 700;
	}

	.crate-controls > a:hover::after {
		filter: brightness(1.12);
	}

	.crate-controls > a:active::after {
		box-shadow: var(--button-down-shadow);
		scale: 0.9;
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
