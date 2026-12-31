<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { GROUPINGS, toPath, type Address, type Crate, type Grouping } from '$lib/music/browse';
	import SearchIcon from '../icons/SearchIcon.svelte';
	import Choice from './Choice.svelte';

	let {
		address,
		crates,
		hasOpenCrate
	}: { address: Address; crates: Crate[]; hasOpenCrate: boolean } = $props();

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

	const linkTo = (changes: Partial<Address>) => resolve(toPath({ ...address, ...changes }));

	const listedCrateId = $derived(crates.find((crate) => crate.id === address.crateId)?.id);

	const showSearchUnlessTyping = (input: HTMLInputElement) => {
		if (document.activeElement !== input) input.value = address.search;
	};

	function searchFor(search: string) {
		const isFirstLetter = address.search === '';
		goto(linkTo({ search }), {
			replaceState: !isFirstLetter,
			keepFocus: true,
			noScroll: true
		});
	}

	let searchField: HTMLInputElement;
	afterNavigate(({ type }) => {
		if (type === 'popstate') searchField.value = address.search;
		const wasTypedBeforeScriptRan =
			document.activeElement === searchField && searchField.value !== '';
		if (type === 'enter' && wasTypedBeforeScriptRan) searchFor(searchField.value);
	});
</script>

<search>
	<label class="dial">
		<SearchIcon />

		<input
			type="search"
			placeholder="Search artist, album, style"
			aria-label="Search the collection"
			bind:this={searchField}
			{@attach showSearchUnlessTyping}
			oninput={(event) => searchFor(event.currentTarget.value)}
		/>
	</label>

	<Choice
		label="Group by"
		options={GROUPINGS.map((grouping) => ({
			name: GROUPING_NAMES[grouping],
			href: linkTo({ grouping, crateId: null }),
			isCurrent: grouping === address.grouping
		}))}
	/>

	<select
		aria-label="Crate"
		value={listedCrateId ?? ''}
		onchange={(event) =>
			goto(linkTo({ crateId: event.currentTarget.value || null, search: '' }), {
				keepFocus: true
			})}
	>
		<option value="">All crates</option>

		{#each crates as crate (crate.id)}
			<option value={crate.id}>{crate.name}</option>
		{/each}
	</select>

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

	{#if hasOpenCrate}
		<a class="layout" href={linkTo({ layout: address.layout === 'bin' ? 'grid' : 'bin' })}>
			{address.layout === 'bin' ? 'Lay it out' : 'Back in the crate'}
		</a>
	{/if}
</search>

<style>
	search {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		align-items: stretch;
		width: 100%;
		font-size: 0.9rem;
	}

	.dial {
		position: relative;
		display: flex;
		flex: 0 1 20rem;
		gap: 0.6rem;
		align-items: center;
		padding: 0 0.6rem 0.4rem 0.9rem;
		overflow: hidden;
		border: 1px solid var(--key-edge);
		border-radius: 8px;
		background: var(--well);
		box-shadow: var(--well-shadow);
		color: var(--color-amber);
		cursor: text;
	}

	.dial::before,
	.dial::after {
		content: '';
		position: absolute;
		bottom: 0;
	}

	.dial::before {
		inset-inline: 0.9rem;
		height: 6px;
		background:
			repeating-linear-gradient(90deg, currentColor 0 1px, transparent 1px 2.5rem),
			repeating-linear-gradient(90deg, currentColor 0 1px, transparent 1px 0.5rem) bottom / 100% 3px
				no-repeat;
		opacity: 0.45;
		transition: opacity 0.3s;
	}

	.dial::after {
		left: 0.9rem;
		width: 2px;
		height: 9px;
		background: var(--color-cyan);
		box-shadow: 0 0 6px var(--color-cyan);
		transition: left 0.6s cubic-bezier(0.3, 1.2, 0.4, 1);
	}

	.dial:focus-within {
		outline: 2px solid var(--color-cyan);
		outline-offset: 2px;
	}

	.dial:focus-within::before {
		opacity: 0.9;
	}

	.dial:focus-within::after {
		left: calc(100% - 0.9rem - 2px);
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
	}

	input::placeholder {
		color: var(--color-ice);
		opacity: 0.75;
	}

	select {
		width: 10rem;
		padding: 0.4rem 0.8rem;
		border: 1px solid var(--key-edge);
		border-radius: 8px;
		background: var(--key-up);
		box-shadow: var(--key-up-shadow);
		color: var(--color-ice);
		font: inherit;
		cursor: pointer;
	}

	select:hover {
		filter: brightness(1.15);
	}

	option {
		background: var(--color-space-900);
	}

	@supports (appearance: base-select) {
		select,
		select::picker(select) {
			appearance: base-select;
		}

		select {
			align-items: center;
			overflow: hidden;
			white-space: nowrap;
		}

		select::picker-icon {
			color: var(--color-amber);
			font-size: 0.7em;
		}

		select:open {
			background: var(--key-down);
			box-shadow: var(--key-down-shadow);
		}

		select::picker(select) {
			max-height: 60dvh;
			margin-top: 6px;
			padding: 4px;
			border: 1px solid color-mix(in srgb, var(--color-azure) 45%, transparent);
			border-radius: 8px;
			background: var(--color-space-900);
			box-shadow: 0 16px 40px rgb(0 0 0 / 0.7);
			color: var(--color-ice);
			scrollbar-color: var(--color-cobalt) transparent;
			scrollbar-width: thin;
		}

		option {
			padding: 0.45rem 0.7rem;
			border-radius: 5px;
			background: none;
		}

		option:hover,
		option:focus-visible {
			background: color-mix(in srgb, var(--color-cobalt) 45%, transparent);
		}

		option:checked {
			color: var(--color-amber);
		}

		option::checkmark {
			color: var(--color-amber);
		}
	}

	.layout {
		display: flex;
		align-items: center;
		margin-left: auto;
		padding: 0.4rem 1.2rem;
		border: 1px solid var(--key-edge);
		border-radius: 8px;
		background: var(--amber-key);
		box-shadow: var(--amber-key-shadow);
		color: var(--color-space-950);
		font-weight: 650;
		text-decoration: none;
	}

	.layout:hover {
		filter: brightness(1.08);
	}

	.layout:active {
		box-shadow: inset 0 3px 6px rgb(120 55 0 / 0.6);
	}

	@media (max-width: 640px) {
		search {
			gap: 0.4rem;
			font-size: 0.8rem;
		}

		.dial {
			flex-basis: 100%;
		}

		input {
			--smallest-size-that-ios-does-not-zoom: 1rem;
			padding: 0.45rem 0;
			font-size: var(--smallest-size-that-ios-does-not-zoom);
		}

		select {
			flex: 1;
			width: 6rem;
			min-width: 0;
		}

		.layout {
			padding-inline: 0.8rem;
		}
	}
</style>
