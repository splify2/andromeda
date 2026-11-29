import { Button } from '@/components/ui/button'
import { useConfirm } from '@/components/ui/confirm'
import { Block } from '@/components/ui/layout'
import { S } from '@/copy'
import { isPart, routedOutputs, type Spec } from '@/lib/model'
import { notify } from '@/lib/notify'
import { outputBusy } from '@/lib/outrefs'
import { pending, usePending } from '@/lib/pending'

/** Независимые члены группы остаются. Части, принадлежащие выходу, удаляются вместе с ним. */
function ownedOutputs(spec: Spec, name: string): Set<string> {
    const names = new Set([name])
    for (const parent of names) {
        for (const [key, output] of Object.entries(spec.outputs)) {
            if (output.part_of === parent) names.add(key)
        }
    }
    return names
}

export default function VpnOutputs() {
    const { spec } = usePending()
    const [ask, dialog] = useConfirm()

    async function remove(name: string) {
        const confirmed = await ask({ title: S.vpn.removeOutput(name), confirmLabel: S.vlessScreen.udalit2 })
        const current = pending.saved
        const output = current?.outputs[name]
        if (!confirmed || !current || !output || output.kind === 'direct' || isPart(output)) return
        const names = ownedOutputs(current, name)
        const busy = outputBusy(current, name, names)
        if (busy) { notify(busy, 'warning'); return }
        const outputs = Object.fromEntries(Object.entries(current.outputs).filter(([key]) => !names.has(key)))
        pending.edit({ ...current, outputs })
    }

    if (!spec) return null
    const outputs = routedOutputs(spec.outputs)
    return (
        <Block>
            {outputs.length ? (
                <ul className="divide-y divide-border">
                    {outputs.map(([name, output]) => {
                        const busy = outputBusy(spec, name, ownedOutputs(spec, name))
                        const kind = output.kind === 'group' ? S.vpn.group : output.kind
                        return (
                            <li className="flex flex-wrap items-start justify-between gap-2 py-3" key={name}>
                                <div className="min-w-0 space-y-1 text-sm">
                                    <div className="break-all font-medium">{name}</div>
                                    <div className="break-words text-muted-foreground">{kind}{output.members?.length ? ` · ${output.members.join(', ')}` : ''}</div>
                                    {busy && <div className="text-xs text-muted-foreground">{busy}</div>}
                                </div>
                                <Button size="sm" variant="outline" disabled={!!busy} aria-label={S.vpn.removeOutput(name)} onClick={() => void remove(name)}>
                                    {S.vlessScreen.udalit2}
                                </Button>
                            </li>
                        )
                    })}
                </ul>
            ) : <p className="text-sm text-muted-foreground">{S.vpn.noOutputs}</p>}
            {dialog}
        </Block>
    )
}
