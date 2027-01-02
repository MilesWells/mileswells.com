<script lang="ts">
	import { onNavigate } from '$app/navigation';
	import { navigating } from '$app/state';
	import { playSound } from '$lib/music/sound.svelte';

	type Option = { name: string; href: string; isCurrent: boolean };

	let { label, options }: { label: string; options: Option[] } = $props();

	const FARTHEST_TURN = 60;

	const toTurn = (index: number) =>
		-FARTHEST_TURN + (index * 2 * FARTHEST_TURN) / (options.length - 1);

	const current = $derived(options.findIndex(({ isCurrent }) => isCurrent));
	const pointsAt = $derived.by(() => {
		const { pathname = '', search = '' } = navigating.to?.url ?? {};
		const chosen = options.findIndex(({ href }) => href === pathname + search);
		return chosen === -1 ? current : chosen;
	});
	const next = $derived(options[(current + 1) % options.length]);

	const nextPaint = () =>
		new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

	onNavigate(function startTurningBeforeTheCratesRender() {
		if (pointsAt === current) return;
		void playSound('knob');
		return nextPaint();
	});
</script>

<div class="selector">
	<ul role="list" aria-label={label}>
		{#each options as { name, href, isCurrent }, index (name)}
			<li data-side={Math.sign(toTurn(index))}>
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a {href} aria-current={isCurrent ? 'true' : undefined}>{name}</a>
			</li>
		{/each}
	</ul>

	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
	<a class="knob" href={next.href} tabindex="-1" aria-hidden="true">
		<span class="face" style:rotate="{toTurn(pointsAt)}deg"></span>
	</a>
</div>

<style>
	.selector {
		--knob: 2.5rem;
		position: relative;
		display: grid;
		justify-items: center;
	}

	ul {
		display: grid;
		grid-template-columns: minmax(max-content, 1fr) var(--knob) minmax(max-content, 1fr);
		margin: 0;
		padding: 0 0 calc(var(--knob) - 0.15rem);
		list-style: none;
	}

	li {
		display: grid;
		grid-row: 1;
		justify-items: center;
		width: 100%;
	}

	li[data-side='-1'] {
		grid-column: 1;
		justify-items: end;
		translate: 0 1.3rem;
	}

	li[data-side='0'] {
		grid-column: 2;
	}

	li[data-side='1'] {
		grid-column: 3;
		justify-items: start;
		translate: 0 1.3rem;
	}

	ul a {
		position: relative;
		padding: 0.3rem 0.35rem;
		color: inherit;
		line-height: 1.25;
		text-decoration: none;
		white-space: nowrap;
	}

	ul a::before {
		content: '';
		position: absolute;
		inset: -0.35rem 0 auto;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--lamp-off);
		box-shadow: var(--lamp-rim);
		margin-inline: auto;
	}

	ul a[aria-current]::before {
		background: var(--lamp-on);
		box-shadow: var(--lamp-rim), var(--lamp-glow);
	}

	.knob {
		position: absolute;
		bottom: 0;
		width: var(--knob);
		height: var(--knob);
		border-radius: 50%;
		background: var(--spun-metal);
		box-shadow: var(--button-up-shadow);
	}

	.knob:hover {
		filter: brightness(1.08);
	}

	.face {
		position: absolute;
		inset: 0;
		transition: rotate 0.1s ease-out;
	}

	.face::before {
		content: '';
		position: absolute;
		inset: 0.15rem calc(50% - 1.25px) 58%;
		border-radius: 1px;
		background: var(--engraving);
	}
</style>
