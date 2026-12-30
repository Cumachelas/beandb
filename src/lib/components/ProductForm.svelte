<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import { untrack } from 'svelte';
	import { ALL_FLAVORS, CERTS, FLAVORS, ROAST_FOR, type Kind, type Origin, type RoastFor } from '#lib/coffee.ts';
	import type { Product } from '#lib/server/repo.ts';
	import BagFields, { emptyBag } from './BagFields.svelte';
	import Chips from './Chips.svelte';
	import Combo from './Combo.svelte';
	import OriginFields from './OriginFields.svelte';
	import PhotoPicker from './PhotoPicker.svelte';
	import RoastScale from './RoastScale.svelte';
	import SaveForm from './SaveForm.svelte';
	import ShopImport, { type ShopResult } from './ShopImport.svelte';
	import Stepper from './Stepper.svelte';
	import TagInput from './TagInput.svelte';

	let { product, roasters, roaster = '', label, link = '' }: { product?: Product; roasters: string[]; roaster?: string; label?: string; link?: string } = $props();

	let form = $state(untrack(() => ({
		name: product?.name ?? '', roaster: product?.roaster ?? roaster, photoIds: [...(product?.photoIds ?? [])],
		origins: (product?.origins.length ? JSON.parse(JSON.stringify(product.origins)) : [{}]) as Origin[],
		kind: (product?.kind ?? null) as Kind | null, roastFor: (product?.roastFor ?? null) as RoastFor | null, roast: product?.roast ?? null,
		flavors: [...(product?.flavors ?? [])], arabica: product?.arabica ?? null, decaf: product?.decaf ?? false, certs: [...(product?.certs ?? [])],
		score: product?.score ?? null, url: product?.url ?? '', notes: product?.notes ?? '', bag: emptyBag(), wish: false
	})));
	let uploading = $state(0);
	const blend = $derived(form.kind === 'blend' || form.origins.length > 1);
	/** Füllt nur, was noch leer ist. Eigene Eingaben gehen vor. */
	function fill({ url, photoId, coffee: c }: ShopResult) {
		const got: string[] = [];
		const put = (label: string, empty: boolean, has: boolean, set: () => void) => { if (empty && has) { set(); got.push(label); } };
		put('Foto', !form.photoIds.length, !!photoId, () => (form.photoIds = [photoId!]));
		put('Name', !form.name.trim(), !!c.name, () => (form.name = c.name!));
		put('Hersteller', !form.roaster.trim(), !!c.roaster, () => (form.roaster = roasters.find((r) => r.toLowerCase() === c.roaster!.toLowerCase()) ?? c.roaster!));
		put('Röstung', form.roastFor == null, c.roastFor != null, () => (form.roastFor = c.roastFor));
		put('Röststufe', form.roast == null, c.roast != null, () => (form.roast = c.roast));
		put('Aromen', !form.flavors.length, c.flavors.length > 0, () => (form.flavors = c.flavors));
		put('Herkunft', form.origins.length === 1 && !Object.values(form.origins[0]!).some((v) => v?.length), c.origins.some((o) => Object.keys(o).length), () => {
			form.origins = c.origins;
			form.kind ??= c.kind;
		});
		put('Arabica-Anteil', form.arabica == null, c.arabica != null, () => (form.arabica = c.arabica));
		put('Entkoffeiniert', !form.decaf, c.decaf, () => (form.decaf = true));
		put('Zertifikate', !form.certs.length, c.certs.length > 0, () => (form.certs = c.certs));
		put('SCA-Punkte', form.score == null, c.score != null, () => (form.score = c.score));
		put('Inhalt', form.bag.weight == null, c.weight != null, () => (form.bag.weight = c.weight));
		put('Preis', form.bag.price == null, c.price != null, () => (form.bag.price = c.price));
		if (!form.url) form.url = url;
		return got;
	}
	const extras = $derived([form.arabica != null, form.decaf, form.certs.length > 0, form.score != null, !!form.url].filter(Boolean).length);
</script>

{#if !product}<div class="mb-7"><ShopImport {link} onfill={fill} /></div>{/if}
<SaveForm payload={() => $state.snapshot(form)} busy={uploading > 0} {label} done="Kaffee gespeichert">
	<section class="grid gap-5">
		<PhotoPicker bind:ids={form.photoIds} bind:uploading />
		<Combo label="Hersteller" options={roasters} required creates eager bind:value={form.roaster} placeholder="z. B. Stoll Kaffee" />
		<div>
			<label class="label" for="name">Name</label>
			<input id="name" class="field text-lg font-bold" bind:value={form.name} required maxlength="120" placeholder="z. B. Hambela" autocomplete="off" autocapitalize="words" />
		</div>
		<Chips label="Geröstet für" cols={3} options={ROAST_FOR.map((r) => ({ value: r.id, label: r.name, hint: r.hint }))} bind:value={form.roastFor} />
		<RoastScale value={form.roast} onpick={(v) => (form.roast = v)} />
		<TagInput label="Aromen laut Packung" options={ALL_FLAVORS} groups={FLAVORS} placeholder="z. B. Pfirsich" bind:value={form.flavors} />
	</section>

	<section class="grid gap-4">
		<h2>Herkunft</h2>
		<Chips cols={2} options={[{ value: 'single', label: 'Single Origin' }, { value: 'blend', label: 'Blend' }]}
			bind:value={form.kind} />
		<OriginFields bind:origins={form.origins} {blend} />
	</section>

	{#if !product}
		<section class="grid gap-4">
			<div><h2>Packung</h2><p class="hint mt-1">Freiwillig. Damit weiss beandb, wie frisch er ist und wie viel übrig bleibt.</p></div>
			{#if !form.wish}<BagFields bind:bag={form.bag} />{/if}
			<label class="flex min-h-12 items-center gap-3 font-semibold"><input type="checkbox" class="check" bind:checked={form.wish} /> Habe ich noch nicht, auf die Wunschliste</label>
		</section>
	{/if}

	<details class="group" open={extras > 0}>
		<summary class="flex min-h-11 items-center gap-2 font-semibold text-leaf"><ChevronDown size={20} strokeWidth={3} class="transition-transform group-open:rotate-180" /> Mehr Details{extras ? ` (${extras})` : ''}</summary>
		<div class="grid gap-5 pt-3">
			<Chips label="Entkoffeiniert" cols={2} options={[{ value: true, label: 'Ja' }, { value: false, label: 'Nein' }]} bind:value={() => form.decaf, (v) => (form.decaf = v === true)} />
			<div class="grid grid-cols-2 gap-3">
				<Stepper label="Arabica-Anteil" unit="%" step={5} start={100} max={100} bind:value={form.arabica} />
				<Stepper label="SCA-Punkte" step={0.25} start={86} max={100} bind:value={form.score} />
			</div>
			<TagInput label="Zertifikate" options={CERTS} placeholder="z. B. Bio" max={10} bind:value={form.certs} />
			<div>
				<label class="label" for="link">Link zum Shop</label>
				<input id="link" class="field" inputmode="url" bind:value={form.url} maxlength="500" placeholder="roesterei.ch/kaffee" autocomplete="off" autocapitalize="off" />
			</div>
		</div>
	</details>

	<div>
		<label class="label" for="notiz">Notiz</label>
		<textarea id="notiz" class="field" rows="3" maxlength="2000" bind:value={form.notes}></textarea>
	</div>
</SaveForm>
