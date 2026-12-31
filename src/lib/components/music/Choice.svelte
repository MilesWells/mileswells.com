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
		gap: 2px;
		margin: 0;
		padding: 3px;
		border: 1px solid var(--key-edge);
		border-radius: 8px;
		background: var(--well);
		box-shadow: var(--well-shadow);
		list-style: none;
	}

	a {
		display: grid;
		justify-items: center;
		gap: 0.3rem;
		padding: 0.35rem 0.85rem 0.4rem;
		border-radius: 5px;
		background: var(--key-up);
		box-shadow: var(--key-up-shadow);
		color: var(--color-ice);
		line-height: 1.25;
		text-decoration: none;
		white-space: nowrap;
	}

	a::before {
		content: '';
		width: 1.1rem;
		height: 3px;
		border-radius: 2px;
		background: var(--lamp-off);
		transition:
			background 0.2s,
			box-shadow 0.2s;
	}

	a:hover {
		color: #fff;
		filter: brightness(1.15);
	}

	a:active,
	a[aria-current] {
		background: var(--key-down);
		box-shadow: var(--key-down-shadow);
	}

	a[aria-current] {
		color: var(--color-amber);
	}

	a[aria-current]::before {
		background: var(--color-amber);
		box-shadow: var(--lamp-glow);
	}

	@media (max-width: 640px) {
		a {
			padding-inline: 0.65rem;
		}
	}
</style>
