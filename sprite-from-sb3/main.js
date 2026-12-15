import escapeHTML from "../lib/htmlEscape.js";

const sb3Input = document.querySelector("#sb3Input");
const spriteSelector = document.querySelector("#spriteSelector");
const submit = document.querySelector("#submit");

sb3Input.value = "";

sb3Input.addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  JSZip.loadAsync(file).then(zip => {
    if (!zip.files["project.json"]) {
      alert("正しいsb3ファイルではありません: project.json が存在しません。");
      spriteSelector.innerHTML = "";
      submit.style.display = "none";
      return;
    }
    zip.files["project.json"].async("string").then(jsonStr => {
      try {
        const json = JSON.parse(jsonStr);
        spriteSelector.innerHTML = "";
        json.targets.forEach((element, i) => {
          const spriteSelectorElement = document.createElement("div");
          spriteSelectorElement.innerHTML = `<label><input type="radio" name="spriteSelector" data-index="${i}">${escapeHTML(element.name) + (element.isStage ? " (非推奨)" : "")}</label>`;
          spriteSelector.append(spriteSelectorElement);
        });
        const firstSprite = spriteSelector.querySelectorAll("input[type='radio']")[1];
        if(firstSprite) firstSprite.checked = true;
        window.onbeforeunload = e => e.preventDefault();
        submit.style.display = "block";
      }catch(e){
        alert("正しいsb3ファイルではありません: project.json のパースに失敗しました。");
        spriteSelector.innerHTML = "";
        submit.style.display = "none";
      }
    });
  }).catch(() => {
    alert("正しいsb3ファイルではありません: sb3の展開に失敗しました。");
    spriteSelector.innerHTML = "";
    submit.style.display = "none";
  });
});

submit.addEventListener("click", () => {
  const file = sb3Input.files[0];
  if(!file){
    alert("sb3ファイルが選択されていません。");
    spriteSelector.innerHTML = "";
    submit.style.display = "none";
    return;
  }
  const selectedSprite = spriteSelector.querySelector("input[name='spriteSelector']:checked");
  if(!selectedSprite){
    alert("スプライトが選択されていません。");
    return;
  }
  const index = selectedSprite.dataset.index;
  JSZip.loadAsync(file).then(zip => {
    zip.files["project.json"].async("string").then(async (jsonStr) => {
      const sprite = JSON.parse(jsonStr).targets[index];
      if (sprite.isStage && !confirm("Stage が選択されています。Scratchで読み込んだ場合の動作は一切保証されませんが、よろしいですか？")) return;
      const sprite3 = new JSZip();
      sprite3.file("sprite.json", JSON.stringify(sprite));

      sprite.costumes.forEach(element => sprite3.file(element.md5ext, zip.files[element.md5ext].async("blob"), {binary: true}));
      sprite.sounds.forEach(element => sprite3.file(element.md5ext, zip.files[element.md5ext].async("blob"), {binary: true}));

      const sprite3Blob = await sprite3.generateAsync({type: "blob", compression: "DEFLATE", compressionOptions: {level: 9}});
      const a = document.createElement("a");
      a.href = URL.createObjectURL(sprite3Blob);
      a.download = `${sprite.name}.sprite3`;
      a.click();
      URL.revokeObjectURL(a.href);
      window.onbeforeunload = null;
    });
  }).catch(() => {
    alert("正しいsb3ファイルではありません: sb3の展開に失敗しました。");
    spriteSelector.innerHTML = "";
    submit.style.display = "none";
  });
});