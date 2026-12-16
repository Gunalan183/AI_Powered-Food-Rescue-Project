# Food Condition Dataset

The food-condition classifier trains on images organized by visual condition:

```
datasets/food-condition/
    fresh_looking/           # images that look fresh/safe
    visibly_deteriorated/    # images showing clear spoilage/mold/damage
    uncertain/               # ambiguous images
```

## Requirements

- At least **20 images per class** (more is better — aim for 100+).
- Common formats: jpg, jpeg, png, webp, bmp.
- Images should be real food donation photos, not stock art where possible.

## Suggested sources (check licenses before use)

- [Roboflow Universe](https://universe.roboflow.com/) — food freshness/spoilage datasets
- [Kaggle](https://www.kaggle.com/) — search "food freshness", "food spoilage"
- Self-captured photos from real donations (best for this project)

## Training

```powershell
cd ai-service
.\.venv\Scripts\Activate.ps1
python scripts/train_food_condition.py --epochs 15
```

The script validates the dataset, trains a small CNN, evaluates on a held-out
split, and saves the model to `ai-service/models/food_condition_model/`
plus `labels.json` and `metrics.json`. The FastAPI service picks it up
automatically via `FOOD_CONDITION_MODEL_PATH` (default `models/food_condition_model`).

Until a model exists, `/predict/food-condition` runs in clearly-labelled
demo mode and always returns `requiresHumanVerification: true`.
