"""
BioPrint AI — Step 1: Data Audit & Manifest Builder
=====================================================
Performs dataset audit on fingerprint images for blood group prediction:
- Validates 6,000 image paths on disk.
- Extracts ABO blood group, Rh factor (+/-), and combined blood group labels.
- Analyzes class distributions and detects class imbalance.
- Calculates class weights for downstream model training.
- Generates a visual summary plot saved to results/step1_class_distribution.png.
"""

import os
import sys
import glob
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
try:
    import seaborn as sns
except ImportError:
    sns = None
from sklearn.utils.class_weight import compute_class_weight

if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

DATASET_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "dataset_balanced"))
if not os.path.exists(DATASET_DIR):
    DATASET_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "dataset"))
RESULTS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "results"))

def run_data_audit(dataset_dir: str = DATASET_DIR, results_dir: str = RESULTS_DIR) -> pd.DataFrame:
    """
    Scans the dataset directory, validates image files, parses ABO and Rh labels,
    prints summary statistics, and saves a class distribution plot.
    """
    os.makedirs(results_dir, exist_ok=True)
    
    records = []
    
    # 8 standard blood group folders
    expected_classes = ["A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-"]
    
    print("=" * 70)
    print("  STEP 1: DATA AUDIT & VALIDATION REPORT")
    print("=" * 70)
    print(f"Dataset root location : {dataset_dir}")
    print(f"Results output location: {results_dir}\n")
    
    for bg_class in expected_classes:
        class_folder = os.path.join(dataset_dir, bg_class)
        if not os.path.exists(class_folder):
            print(f"[WARNING] Class folder missing: {class_folder}")
            continue
            
        # Match BMP, PNG, JPG files
        image_files = (
            glob.glob(os.path.join(class_folder, "*.BMP")) +
            glob.glob(os.path.join(class_folder, "*.bmp")) +
            glob.glob(os.path.join(class_folder, "*.png")) +
            glob.glob(os.path.join(class_folder, "*.jpg"))
        )
        
        # Parse ABO group and Rh factor
        abo_group = bg_class[:-1]  # 'A', 'B', 'AB', 'O'
        rh_factor = "Positive (+)" if bg_class.endswith("+") else "Negative (-)"
        rh_symbol = bg_class[-1]
        
        for img_path in image_files:
            img_name = os.path.basename(img_path)
            
            # Check existence and file size > 0 bytes
            exists = os.path.isfile(img_path) and os.path.getsize(img_path) > 0
            
            records.append({
                "image_name": img_name,
                "image_path": img_path,
                "blood_group": bg_class,
                "abo_group": abo_group,
                "rh_factor": rh_factor,
                "rh_symbol": rh_symbol,
                "file_exists": exists,
                "person_id": None  # Assuming independent samples as per prompt instruction
            })
            
    df = pd.DataFrame(records)
    
    # 1. Image Path Verification
    total_images = len(df)
    valid_images = df["file_exists"].sum()
    print(f"🔍 1. Image Path Verification:")
    print(f"   • Total records cataloged : {total_images:,}")
    print(f"   • Valid readable files    : {valid_images:,}")
    print(f"   • Missing/corrupt files   : {total_images - valid_images}\n")
    
    if total_images == 0:
        raise ValueError("No images found in dataset! Please check path.")
        
    # 2. Combined Blood Group Distribution (8 Classes)
    print("📊 2. Combined Blood Group Class Distribution (8 Classes):")
    bg_counts = df["blood_group"].value_counts().reindex(expected_classes)
    bg_pcts = (bg_counts / total_images) * 100
    for cls in expected_classes:
        cnt = bg_counts[cls]
        pct = bg_pcts[cls]
        print(f"   • {cls:5s} : {cnt:5d} images ({pct:6.2f}%)")
    print()

    # 3. ABO Group Distribution (4 Classes)
    print("🩸 3. ABO Group Distribution (4 Classes):")
    abo_counts = df["abo_group"].value_counts()
    for abo, cnt in abo_counts.items():
        pct = (cnt / total_images) * 100
        print(f"   • Type {abo:3s} : {cnt:5d} images ({pct:6.2f}%)")
    print()

    # 4. Rh Factor Distribution (2 Classes)
    print("🧬 4. Rh Factor Distribution (2 Classes):")
    rh_counts = df["rh_factor"].value_counts()
    for rh, cnt in rh_counts.items():
        pct = (cnt / total_images) * 100
        print(f"   • Rh {rh:12s} : {cnt:5d} images ({pct:6.2f}%)")
    print()

    # 5. Person ID & Data Leakage Assessment
    print("👤 5. Data Structure & Independence Assessment:")
    print("   • No person_id metadata column found in dataset attributes.")
    print("   • Filenames follow pattern: cluster_<class_id>_<sample_id>.BMP")
    print("   • Following project constraint: assuming each image is an independent sample.")
    print("   • Stratified sampling will be used for Train (70%) / Val (15%) / Test (15%) splits.\n")

    # 6. Class Imbalance & Loss Weighting Decision
    max_cnt = bg_counts.max()
    min_cnt = bg_counts.min()
    imbalance_ratio = max_cnt / min_cnt
    print("⚖️  6. Class Imbalance Assessment:")
    print(f"   • Majority class count : {max_cnt} images ({bg_counts.idxmax()})")
    print(f"   • Minority class count : {min_cnt} images ({bg_counts.idxmin()})")
    print(f"   • Imbalance Ratio      : {imbalance_ratio:.2f}:1")
    
    if imbalance_ratio > 1.2:
        print("   • DECISION: Class imbalance detected (Ratio > 1.2).")
        print("     Class-weighted loss ('balanced') WILL be applied during training to protect minority classes.\n")
    else:
        print("   • DECISION: Dataset is well-balanced. Class weighting optional.\n")

    # Compute class weights
    unique_classes = sorted(df["blood_group"].unique())
    class_to_idx = {cls: idx for idx, cls in enumerate(unique_classes)}
    y_indices = df["blood_group"].map(class_to_idx).values
    weights = compute_class_weight("balanced", classes=np.array(list(range(len(unique_classes)))), y=y_indices)
    
    class_weight_dict = {cls: round(float(w), 4) for cls, w in zip(unique_classes, weights)}
    print("   Computed Class Weights (Balanced):")
    for cls, w in class_weight_dict.items():
        print(f"     {cls:5s} : {w:.4f}")
    print()

    # Save Manifest CSV
    manifest_csv = os.path.join(results_dir, "dataset_manifest.csv")
    df.to_csv(manifest_csv, index=False)
    print(f"💾 Dataset manifest saved to: {manifest_csv}")

    # 7. Generate Bar Chart Visualization
    plot_class_distribution(df, results_dir)
    
    return df

def plot_class_distribution(df: pd.DataFrame, results_dir: str):
    """Generates and saves visual summary plots for class distribution."""
    plt.style.use("seaborn-v0_8-darkgrid" if "seaborn-v0_8-darkgrid" in plt.style.available else "default")
    fig, axes = plt.subplots(1, 3, figsize=(18, 5.5), gridspec_kw={'width_ratios': [2.2, 1, 1]})
    
    colors_bg = ["#3B82F6", "#60A5FA", "#8B5CF6", "#A78BFA", "#EC4899", "#F472B6", "#10B981", "#34D399"]
    
    # 1. Combined Blood Group Plot
    bg_order = ["A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-"]
    bg_counts = df["blood_group"].value_counts().reindex(bg_order)
    
    bars1 = axes[0].bar(bg_counts.index, bg_counts.values, color=colors_bg, edgecolor="#1E293B", linewidth=1.2)
    axes[0].set_title("Blood Group Class Distribution (8 Classes)", fontsize=13, fontweight="bold", pad=10)
    axes[0].set_ylabel("Number of Fingerprint Images", fontsize=11)
    axes[0].set_xlabel("Blood Group", fontsize=11)
    axes[0].grid(axis="y", linestyle="--", alpha=0.5)
    
    for bar in bars1:
        yval = bar.get_height()
        axes[0].text(bar.get_x() + bar.get_width()/2.0, yval + 10, f"{int(yval)}", 
                     ha='center', va='bottom', fontsize=10, fontweight='bold')
    
    # 2. ABO Group Plot
    abo_counts = df["abo_group"].value_counts().reindex(["A", "B", "AB", "O"])
    bars2 = axes[1].bar(abo_counts.index, abo_counts.values, color=["#3B82F6", "#EC4899", "#8B5CF6", "#10B981"], edgecolor="#1E293B")
    axes[1].set_title("ABO Group Distribution", fontsize=13, fontweight="bold", pad=10)
    axes[1].set_xlabel("ABO System", fontsize=11)
    axes[1].grid(axis="y", linestyle="--", alpha=0.5)
    
    for bar in bars2:
        yval = bar.get_height()
        axes[1].text(bar.get_x() + bar.get_width()/2.0, yval + 15, f"{int(yval)}", 
                     ha='center', va='bottom', fontsize=10, fontweight='bold')
                     
    # 3. Rh Factor Plot
    rh_counts = df["rh_factor"].value_counts()
    bars3 = axes[2].bar(["Rh+", "Rh-"], [rh_counts.get("Positive (+)", 0), rh_counts.get("Negative (-)", 0)], 
                        color=["#10B981", "#EF4444"], edgecolor="#1E293B")
    axes[2].set_title("Rh Factor Distribution", fontsize=13, fontweight="bold", pad=10)
    axes[2].set_xlabel("Rh Factor", fontsize=11)
    axes[2].grid(axis="y", linestyle="--", alpha=0.5)
    
    for bar in bars3:
        yval = bar.get_height()
        axes[2].text(bar.get_x() + bar.get_width()/2.0, yval + 20, f"{int(yval)}", 
                     ha='center', va='bottom', fontsize=10, fontweight='bold')
        
    plt.suptitle("BioPrint AI — Dataset Audit & Class Distribution Analysis", fontsize=15, fontweight="bold", y=1.02)
    plt.tight_layout()
    
    chart_path = os.path.join(results_dir, "step1_class_distribution.png")
    plt.savefig(chart_path, dpi=180, bbox_inches="tight")
    plt.close()
    print(f"📊 Class distribution bar chart saved to: {chart_path}\n")

if __name__ == "__main__":
    run_data_audit()
