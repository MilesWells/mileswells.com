<script lang="ts">
	type Option = { name: string; href: string; isCurrent: boolean };

	let { label, options }: { label: string; options: Option[] } = $props();
</script>

<ul role="list" aria-label={label}>
	{#each options as { name, href, isCurrent } (name)}
		<li>
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a {href} aria-current={isCurrent ? 'true' : undefined}>{name}</a>
		</li>
	{/each}
</ul>

<style>
	ul {
		display: inline-flex;
		margin: 0;
		padding: 3px;
		border: 1px solid color-mix(in srgb, var(--color-azure) 45%, transparent);
		border-radius: 99px;
		background: var(--color-space-950);
		list-style: none;
	}

	a {
		display: block;
		padding: 0.4rem 0.85rem;
		border-radius: 99px;
		color: var(--color-ice);
		text-decoration: none;
		white-space: nowrap;
	}

	a:hover {
		color: var(--color-cyan);
	}

	a[aria-current] {
		background: var(--color-ice);
		color: var(--color-space-950);
	}

	@media (max-width: 640px) {
		a {
			padding-inline: 0.7rem;
		}
	}
</style>
