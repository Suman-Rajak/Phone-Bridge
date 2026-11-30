# SmartDoc preview baseline

On 2026-11-29 two local runs of `pnpm bench:vision` each measured **0.789064 mean polygon IoU** over nine annotated frames from three official sample clips. The second run differed from the first by 0.000000. The roadmap target is 0.90. This sample fell short by 0.110936. [Raw baseline](../../../bench/baseline.json) · [Sampling and attribution](../../understand/datasets.md)

The first run created the baseline after checksum verification. Both runs used the preview detector on the same three frame positions per clip. Archived video and annotation files stay in the ignored dataset cache.
