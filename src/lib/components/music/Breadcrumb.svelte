<script lang="ts">
	import { resolve } from '$app/paths';
	import { toPath, type Address, type Crate } from '$lib/music/browse';

	let { address, openCrate }: { address: Address; openCrate: Crate | null } = $props();
</script>

<nav aria-label="Breadcrumb">
	<ol role="list">
		<li><a href={resolve('/')}>Miles Wells</a></li>

		{#if openCrate}
			<li>
				<a href={resolve(toPath({ ...address, crateId: null, search: '' }))}>All Crates</a>
			</li>

			<li aria-current="page">{openCrate.name}</li>
		{/if}
	</ol>
</nav>

<style>
	nav {
		min-width: 0;
	}

	ol {
		display: flex;
		margin: 0;
		padding: 0;
		list-style: none;
		white-space: nowrap;
	}

	li + li::before {
		content: '/' / '';
		margin-inline: 0.35em;
	}

	[aria-current] {
		overflow: hidden;
		text-overflow: ellipsis;
	}

	a {
		color: inherit;
		text-decoration: none;
	}

	a:hover {
		text-decoration: underline;
		text-decoration-thickness: 1px;
	}
</style>
