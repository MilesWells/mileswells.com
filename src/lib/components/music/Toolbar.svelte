<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { GROUPINGS, toPath, type Address, type Crate, type Grouping } from '$lib/music/browse';
	import SearchIcon from '../icons/SearchIcon.svelte';
	import Choice from './Choice.svelte';
	import MotionSwitch from './MotionSwitch.svelte';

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

	const FM_MEGAHERTZ = [88, 90, 92, 94, 96, 98, 100, 102, 104, 106, 108];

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
				oninput={(event) => searchFor(event.currentTarget.value)}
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

	select {
		width: 12rem;
		height: 2.4rem;
		margin-bottom: 0.1rem;
		padding: 0 0.5rem 0 0.9rem;
		border: 2px solid var(--dial-glass-edge);
		border-radius: 3px;
		background: var(--dial-glass);
		box-shadow: var(--dial-glass-shadow);
		color: var(--color-ice);
		font: inherit;
		font-size: 0.95rem;
		text-shadow: var(--dial-text-glow);
		cursor: pointer;
	}

	select:hover {
		color: #fff;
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
			content: '';
			width: 1.5rem;
			height: 1.5rem;
			border-radius: 50%;
			background:
				linear-gradient(var(--engraving), var(--engraving)) center 2px / 2px 40% no-repeat,
				var(--spun-metal);
			box-shadow: var(--button-up-shadow);
			transition: rotate 0.25s;
		}

		select:open::picker-icon {
			rotate: 130deg;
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
			font-size: 0.9rem;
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
			color: var(--color-cyan);
		}

		option::checkmark {
			color: var(--color-cyan);
		}
	}

	.layout {
		display: grid;
		justify-items: center;
		gap: 0.3rem;
		margin-left: auto;
		padding: 0.3rem 0.4rem 0.2rem;
		color: inherit;
		line-height: 1.25;
		text-decoration: none;
	}

	.layout::after {
		content: '';
		width: 1.6rem;
		height: 1.6rem;
		border-radius: 50%;
		background: var(--spun-metal);
		box-shadow: var(--button-up-shadow);
	}

	.layout:hover::after {
		filter: brightness(1.12);
	}

	.layout:active::after {
		box-shadow: var(--button-down-shadow);
		scale: 0.9;
	}

	.toolbar :global(> button) {
		margin-left: auto;
	}

	.toolbar:has(.layout) :global(> button) {
		margin-left: 0;
	}

	@media (max-width: 900px) {
		.toolbar {
			column-gap: 0.5rem;
		}

		select {
			width: 7rem;
		}

		.layout {
			max-width: 4.6rem;
			padding-inline: 0;
			text-align: center;
		}

		.toolbar:has(.layout) :global(> button) {
			margin-left: auto;
		}
	}

	@media (max-width: 640px) {
		.toolbar {
			gap: 0.4rem 0.3rem;
			font-size: 0.75rem;
		}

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

		select {
			flex: 1 1 7rem;
		}
	}
</style>
