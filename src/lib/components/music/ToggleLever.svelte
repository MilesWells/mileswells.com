<script lang="ts">
	let { name, isOn }: { name: string; isOn: boolean } = $props();
</script>

<span class="toggle" data-is-on={isOn}>
	<span class="name">{name}</span>

	<span class="mount" aria-hidden="true">
		<span class="lever"></span>

		<span class="positions">
			<span>On</span>

			<span>Off</span>
		</span>
	</span>
</span>

<style>
	.toggle {
		display: grid;
		justify-items: center;
		gap: 0.3rem;
		line-height: 1.25;
	}

	.name {
		position: relative;
	}

	.name::before {
		content: '';
		position: absolute;
		inset: calc(50% - 0.25rem) calc(100% + 0.4rem) auto auto;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--lamp-off);
		box-shadow: var(--lamp-rim);
	}

	[data-is-on='true'] .name::before {
		background: var(--lamp-on);
		box-shadow: var(--lamp-rim), var(--lamp-glow);
	}

	.mount {
		position: relative;
		width: 1.5rem;
		height: 2.5rem;
	}

	.mount::before {
		content: '';
		position: absolute;
		inset: 0.5rem 0;
		border-radius: 50%;
		background:
			radial-gradient(closest-side, #0b0a08 42%, #6d675c 46% 54%, transparent 58%),
			var(--spun-metal);
		box-shadow: var(--button-up-shadow);
	}

	.lever {
		position: absolute;
		inset: 0 0.42rem 50%;
		border-radius: 0.34rem 0.34rem 0.2rem 0.2rem;
		background: linear-gradient(90deg, #6f6a60, #fffdf6 32%, #c9c4b8 58%, #5d584e);
		box-shadow:
			0 0 0 0.5px #4f493d,
			0 3px 4px rgb(0 0 0 / 0.5);
		clip-path: polygon(0 -10%, 100% -10%, 100% 35%, 78% 130%, 22% 130%, 0 35%);
		transform-origin: bottom;
		transition: transform 0.14s ease-in;
	}

	[data-is-on='false'] .lever {
		transform: scaleY(-1);
	}

	.positions {
		position: absolute;
		inset: 0 auto 0 calc(100% + 0.3rem);
		display: grid;
		align-content: space-between;
		line-height: 1;
	}

	.toggle:hover .mount {
		filter: brightness(1.08);
	}
</style>
