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
		padding: 0.3rem 0 0;
		border: 1px solid transparent;
		border-block-end: 0;
		list-style: none;
	}

	ul:has(> :nth-child(2)) {
		border-image: linear-gradient(currentColor 0.35rem, transparent 0) 1;
	}

	a {
		display: grid;
		justify-items: center;
		gap: 0.3rem;
		min-width: 3.4rem;
		padding: 0 0.4rem 0.2rem;
		color: inherit;
		line-height: 1.25;
		text-decoration: none;
		white-space: nowrap;
	}

	a::after {
		content: '';
		width: 1.6rem;
		height: 1.6rem;
		border-radius: 50%;
		background: var(--spun-metal);
		box-shadow: var(--button-up-shadow);
		transition: scale 0.12s;
	}

	a:hover::after {
		filter: brightness(1.12);
	}

	a:active::after,
	a[aria-current]::after {
		box-shadow: var(--button-down-shadow);
		scale: 0.9;
	}

	a[aria-current] {
		-webkit-text-stroke: 0.5px;
	}

	a[aria-current]::after {
		background:
			var(--dial-light) center / 55% 55% no-repeat,
			var(--spun-metal);
	}

	@media (max-width: 700px) {
		a {
			min-width: 2.9rem;
			padding-inline: 0.2rem;
		}
	}
</style>
