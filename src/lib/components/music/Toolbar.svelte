<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { GROUPINGS, toPath, type Address, type Crate, type Grouping } from '$lib/music/browse';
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
	<input
		type="search"
		placeholder="Search artist, album, style"
		aria-label="Search the collection"
		bind:this={searchField}
		{@attach showSearchUnlessTyping}
		oninput={(event) => searchFor(event.currentTarget.value)}
	/>

	<Choice
		label="Group by"
		options={GROUPINGS.map((grouping) => ({
			name: GROUPING_NAMES[grouping],
			href: linkTo({ grouping, crateId: null }),
			isCurrent: grouping === address.grouping
		}))}
	/>

	{#if hasOpenCrate}
		<a
			class="all-crates"
			href={linkTo({ crateId: null, search: '' })}
			aria-label="All crates"
			title="All crates"
		>
			← <span>All crates</span>
		</a>
	{/if}

	<select
		aria-label="Crate"
		value={address.crateId ?? ''}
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
		align-items: center;
		font-size: 0.9rem;
	}

	input,
	select {
		padding: 0.55rem 1rem;
		border: 1px solid color-mix(in srgb, var(--color-azure) 45%, transparent);
		border-radius: 99px;
		background: var(--color-space-950);
		color: var(--color-ice);
		font: inherit;
	}

	input {
		width: 14rem;
	}

	select {
		width: 9rem;
	}

	.all-crates,
	.layout {
		padding: 0.6rem 1.1rem;
		border: 1px solid var(--color-amber);
		border-radius: 99px;
		font-weight: 650;
		text-decoration: none;
	}

	.all-crates {
		background: var(--color-space-950);
		color: var(--color-amber);
	}

	.layout {
		background: var(--color-amber);
		color: var(--color-space-950);
	}

	input::placeholder {
		color: var(--color-ice);
		opacity: 0.75;
	}

	@media (max-width: 640px) {
		search {
			width: 100%;
			gap: 0.4rem;
			font-size: 0.8rem;
		}

		input {
			width: 100%;
			--smallest-size-that-ios-does-not-zoom: 1rem;
			font-size: var(--smallest-size-that-ios-does-not-zoom);
		}

		.all-crates {
			padding-inline: 0.8rem;
		}

		.all-crates span {
			display: none;
		}

		select {
			flex: 1;
			width: 6rem;
			min-width: 0;
		}
	}
</style>
