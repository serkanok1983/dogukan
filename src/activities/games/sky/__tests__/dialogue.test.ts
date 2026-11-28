import { expect, it } from "vitest";
import { compareArrows, friendDialogue, nearbySign } from "../dialogue";
import { STAGES } from "../world";

it("iki çanda da dört nokta olduğunda Yel geri ok ile ileri okun farkını söyler", () => {
  const [, forward, back] = STAGES[17].story!.marks;
  expect(compareArrows(back, forward)).toBe("İkisinde de dört nokta var. Bu geri ok. Şimdi ileri oku bul.");
  expect(compareArrows(forward, forward)).toBeUndefined();
});

it.each([
  [18, 0, 1, "İlk"],
  [19, 0, 2, "İkinci"],
  [20, 1, 2, "Üçüncü"],
] as const)("ada %i aynı yön ve sayılı iki hedefin ayrıldığı resmi hem hatada hem dönüşte tarif eder", (index, wanted, other, ordinal) => {
  const story = STAGES[index].story!;
  const first = story.marks[wanted], second = story.marks[other];
  expect(compareArrows(second, first)).toContain(`${ordinal} resme bak. Burada ayak izi var. Aradığın resim yumruk.`);
  expect(friendDialogue(story, wanted, 1).hint).toContain(`${ordinal} resmi yumruk olan oku bul.`);
});

it("oyuncu hangi makaranın yanındaysa Püskül o tabelanın sırasını seslendirir", () => {
  const stage = STAGES[18], story = stage.story!;
  expect(nearbySign(story, stage.spawn)).toBeUndefined();
  expect(nearbySign(story, story.marks[0])).toContain("yumruk, ayak izi, yumruk");
  expect(nearbySign(story, story.marks[1])).toContain("ayak izi, yumruk, ayak izi");
});

it("İpek aynı basılı üç resmi yıldız hangi uçtaysa oradan okuyup iki ayrı sıra verir", () => {
  const story = STAGES[21].story!;
  const [leftStar, rightStar] = story.marks;
  expect(nearbySign(story, leftStar)).toContain("Yıldız solda. Yıldızdan başlayınca ayak izi, ayak izi, yumruk görünüyor.");
  expect(nearbySign(story, rightStar)).toContain("Yıldız sağda. Yıldızdan başlayınca yumruk, ayak izi, ayak izi görünüyor.");
  expect(compareArrows(rightStar, leftStar)).toContain("Burada yıldız sağda. Yıldızı solda olan oku bul.");
  expect(friendDialogue(story, 1, 1).hint).toContain("Bas, bas.");
});

it("Çakıl eş sol okları yıldızdan itibaren karşılaştırır ve altı hareketi doğru uçtan söyler", () => {
  const story = STAGES[23].story!;
  expect(compareArrows(story.marks[2], story.marks[1])).toContain("Yıldızdan başla. İlk resme bak. Burada ayak izi var. Aradığın resim yumruk.");
  expect(friendDialogue(story, 3, 0).hint).toContain("Bas, vur, bas. Vur, vur, bas.");
  expect(friendDialogue(story, 3, 4)).toMatchObject({ goal: "Şimdi vur", hint: expect.stringContaining("Vur, bas.") });
  expect(friendDialogue(story, 3, 5).goal).toBe("Şimdi bas");
});
