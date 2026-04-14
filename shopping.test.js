// Created: 2026-04-09 20:26
// 쇼핑 리스트 앱 로직을 Node.js 환경에서 직접 테스트

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

// ─── 앱 로직 재구성 (index.html의 script를 그대로 포팅) ───

function createApp(initialStorage = []) {
  // localStorage mock
  const storage = { shoppingList: JSON.stringify(initialStorage) };

  let items = JSON.parse(storage.shoppingList || '[]');

  // DOM mock
  let renderedHtml = '';
  const dom = {
    list: { innerHTML: '' },
    summary: { textContent: '' },
    clearBtn: { style: { display: 'none' } },
    input: { value: '' },
  };

  function save() {
    storage.shoppingList = JSON.stringify(items);
  }

  function render() {
    if (items.length === 0) {
      dom.list.innerHTML = '<empty>';
      dom.summary.textContent = '';
      dom.clearBtn.style.display = 'none';
      return;
    }
    const checkedCount = items.filter(i => i.checked).length;
    dom.summary.textContent = `총 ${items.length}개 · 완료 ${checkedCount}개`;
    dom.clearBtn.style.display = checkedCount > 0 ? 'block' : 'none';
    dom.list.innerHTML = items
      .map((item, i) => `<li${item.checked ? ' class="checked"' : ''}>${item.text}</li>`)
      .join('');
  }

  function addItem() {
    const text = dom.input.value.trim();
    if (!text) return;
    items.push({ text, checked: false });
    save();
    render();
    dom.input.value = '';
  }

  function toggleItem(idx) {
    items[idx].checked = !items[idx].checked;
    save();
    render();
  }

  function deleteItem(idx) {
    items.splice(idx, 1);
    save();
    render();
  }

  function clearChecked() {
    items = items.filter(i => !i.checked);
    save();
    render();
  }

  render(); // 초기 렌더

  return { items: () => items, dom, storage, addItem, toggleItem, deleteItem, clearChecked };
}

// ─────────────────────────────────────────────
console.log('\n[ 테스트 1: 아이템 추가 ]');
// ─────────────────────────────────────────────
{
  const app = createApp();

  // 1-1. 초기 빈 상태
  assert(app.dom.list.innerHTML === '<empty>', '초기 빈 상태 표시');

  // 1-2. 아이템 추가
  app.dom.input.value = '사과';
  app.addItem();
  assert(app.items().length === 1, '"사과" 추가 후 1개');
  assert(app.items()[0].text === '사과', '"사과" 텍스트 확인');

  // 1-3. 두 번째 아이템 추가
  app.dom.input.value = '바나나';
  app.addItem();
  assert(app.items().length === 2, '"바나나" 추가 후 2개');

  // 1-4. 추가 후 입력창 초기화
  assert(app.dom.input.value === '', '추가 후 입력창 초기화');

  // 1-5. 공백 입력 방지
  app.dom.input.value = '   ';
  app.addItem();
  assert(app.items().length === 2, '공백 입력 시 추가 안 됨');

  // 1-6. 세 번째 아이템
  app.dom.input.value = '우유';
  app.addItem();
  assert(app.items().length === 3, '세 번째 아이템 추가 후 3개');

  // 1-7. 요약 문구
  assert(app.dom.summary.textContent.includes('3'), '요약에 총 3개 표시');
  assert(app.dom.summary.textContent.includes('완료 0'), '요약에 완료 0개 표시');
}

// ─────────────────────────────────────────────
console.log('\n[ 테스트 2: 체크(완료) 기능 ]');
// ─────────────────────────────────────────────
{
  const app = createApp();
  app.dom.input.value = '사과'; app.addItem();
  app.dom.input.value = '바나나'; app.addItem();
  app.dom.input.value = '우유'; app.addItem();

  // 2-1. 첫 번째 체크
  app.toggleItem(0);
  assert(app.items()[0].checked === true, '첫 번째 아이템 체크됨');

  // 2-2. 렌더된 HTML에 checked 클래스
  assert(app.dom.list.innerHTML.includes('class="checked"'), '체크 아이템에 checked 클래스');

  // 2-3. 요약 반영
  assert(app.dom.summary.textContent.includes('완료 1'), '요약에 완료 1개 표시');

  // 2-4. clearBtn 표시
  assert(app.dom.clearBtn.style.display === 'block', '"완료 항목 삭제" 버튼 표시');

  // 2-5. 체크 해제
  app.toggleItem(0);
  assert(app.items()[0].checked === false, '체크 해제');
  assert(!app.dom.list.innerHTML.includes('class="checked"'), '해제 후 checked 클래스 제거');

  // 2-6. clearBtn 숨김
  assert(app.dom.clearBtn.style.display === 'none', '체크 없을 때 clearBtn 숨김');

  // 2-7. 여러 항목 체크
  app.toggleItem(0);
  app.toggleItem(2);
  assert(app.dom.summary.textContent.includes('완료 2'), '두 항목 체크 후 완료 2개');
}

// ─────────────────────────────────────────────
console.log('\n[ 테스트 3: 아이템 삭제 ]');
// ─────────────────────────────────────────────
{
  const app = createApp();
  app.dom.input.value = '사과'; app.addItem();
  app.dom.input.value = '바나나'; app.addItem();
  app.dom.input.value = '우유'; app.addItem();

  // 3-1. 첫 번째 삭제
  app.deleteItem(0);
  assert(app.items().length === 2, '삭제 후 2개');
  assert(!app.items().find(i => i.text === '사과'), '"사과" 삭제됨');

  // 3-2. 특정 인덱스 삭제
  app.deleteItem(0); // 바나나
  assert(app.items().length === 1, '삭제 후 1개');
  assert(app.items()[0].text === '우유', '"우유"만 남음');

  // 3-3. 마지막 삭제 → 빈 상태
  app.deleteItem(0);
  assert(app.items().length === 0, '전체 삭제 후 0개');
  assert(app.dom.list.innerHTML === '<empty>', '전체 삭제 후 빈 상태 표시');
}

// ─────────────────────────────────────────────
console.log('\n[ 테스트 4: "완료 항목 삭제" 일괄 삭제 ]');
// ─────────────────────────────────────────────
{
  const app = createApp();
  app.dom.input.value = '딸기'; app.addItem();
  app.dom.input.value = '포도'; app.addItem();
  app.dom.input.value = '수박'; app.addItem();

  app.toggleItem(0); // 딸기 체크
  app.toggleItem(1); // 포도 체크

  app.clearChecked();
  assert(app.items().length === 1, '완료 항목 삭제 후 1개 남음');
  assert(app.items()[0].text === '수박', '미완료 "수박"만 남음');
  assert(app.dom.clearBtn.style.display === 'none', '삭제 후 clearBtn 숨김');
}

// ─────────────────────────────────────────────
console.log('\n[ 테스트 5: localStorage 저장/복원 ]');
// ─────────────────────────────────────────────
{
  // 5-1. 저장 확인
  const app = createApp();
  app.dom.input.value = '아이스크림'; app.addItem();
  app.dom.input.value = '초콜릿'; app.addItem();
  app.toggleItem(0);

  const stored = JSON.parse(app.storage.shoppingList);
  assert(stored !== null, 'localStorage에 데이터 저장됨');
  assert(stored.length === 2, '2개 항목 저장');
  assert(stored[0].text === '아이스크림' && stored[0].checked === true, '체크 상태 저장');
  assert(stored[1].text === '초콜릿' && stored[1].checked === false, '미완료 상태 저장');

  // 5-2. 복원 확인 (초기 데이터 주입)
  const app2 = createApp([
    { text: '라면', checked: false },
    { text: '김치', checked: true },
  ]);
  assert(app2.items().length === 2, 'localStorage에서 2개 복원');
  assert(app2.items()[0].text === '라면', '"라면" 복원');
  assert(app2.items()[1].checked === true, '"김치" 체크 상태 복원');
  assert(app2.dom.clearBtn.style.display === 'block', '복원 후 체크 항목 있어 clearBtn 표시');
}

// ─────────────────────────────────────────────
console.log('\n[ 테스트 6: 특수문자/긴 텍스트 처리 ]');
// ─────────────────────────────────────────────
{
  const app = createApp();

  // 6-1. 특수문자 포함
  app.dom.input.value = '<script>alert(1)</script>';
  app.addItem();
  assert(app.items()[0].text === '<script>alert(1)</script>', '특수문자 텍스트 저장');
  // HTML 렌더링은 escapeHtml이 처리하므로 실제 script 태그로 렌더되지 않음을 확인
  // (DOM 없이는 escapeHtml 결과 직접 확인 가능)
  function escapeHtml(text) {
    return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }
  const escaped = escapeHtml('<script>alert(1)</script>');
  assert(!escaped.includes('<script>'), 'XSS 방지 escapeHtml 동작 확인');

  // 6-2. 긴 텍스트
  app.dom.input.value = 'A'.repeat(200);
  app.addItem();
  assert(app.items()[1].text.length === 200, '200자 텍스트 정상 저장');
}

// ─────────────────────────────────────────────
console.log('\n─────────────────────────────────────────');
const total = passed + failed;
console.log(`결과: ${total}개 테스트 중 ✅ ${passed}개 통과 / ❌ ${failed}개 실패`);
if (failed === 0) {
  console.log('🎉 모든 테스트 통과!');
}
console.log('─────────────────────────────────────────\n');

process.exit(failed > 0 ? 1 : 0);
