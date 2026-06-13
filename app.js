/**
 * =========================================
 * 로또 번호 자동 생성기 - 스크립트 (app.js)
 * 설명: 번호 생성, 조건 필터링, 실시간 분석 및 저장 기능을 
 *       담당하는 코어 자바스크립트 파일입니다.
 * =========================================
 */

document.addEventListener('DOMContentLoaded', () => {
  
  // ==========================================
  // 1. DOM 요소 선택 (참조)
  // ==========================================
  
  // 버튼 관련 요소
  const btnGenerate = document.getElementById('btn-generate');
  const btnSave = document.getElementById('btn-save');
  const btnClearHistory = document.getElementById('btn-clear-history');
  const startBtn = document.getElementById('start-btn');
  
  // 입력 필드 및 체크박스 옵션 관련 요소
  const optBonus = document.getElementById('opt-bonus');
  const inputInclude = document.getElementById('input-include');
  const inputExclude = document.getElementById('input-exclude');
  const optBalancedOE = document.getElementById('opt-balanced-oe');
  
  // 출력 화면 관련 요소
  const lottoBallsContainer = document.getElementById('lotto-balls');
  const bonusContainer = document.getElementById('bonus-container');
  const historyContainer = document.getElementById('history-container');
  const noHistoryMsg = document.getElementById('no-history-msg');
  
  // 통계 분석 수치 관련 요소
  const statOE = document.getElementById('stat-oe');
  const barOE = document.getElementById('bar-oe');
  const statSum = document.getElementById('stat-sum');
  const barSum = document.getElementById('bar-sum');
  const statSumStatus = document.getElementById('stat-sum-status');
  const statRange = document.getElementById('stat-range');
  const statRangeBadges = document.getElementById('stat-range-badges');
  
  // 알림 토스트 관련 요소
  const toastMessage = document.getElementById('toast-message');

  // ==========================================
  // 2. 어플리케이션 상태 관리 변수
  // ==========================================
  let currentNumbers = []; // 현재 생성된 일반 번호 6개
  let currentBonusNumber = null; // 현재 생성된 보너스 번호 (옵션 켰을 때)
  let historyList = []; // 생성 이력 저장 리스트

  // ==========================================
  // 3. 초기 설정 및 복원 로직
  // ==========================================
  
  // 로컬 스토리지로부터 이전 저장 기록 로드
  const storedHistory = localStorage.getItem('lottoHistory');
  if (storedHistory) {
    historyList = JSON.parse(storedHistory);
    renderHistory();
  }

  // ==========================================
  // 4. 스크롤 애니메이션 (Intersection Observer)
  // ==========================================
  
  // 관찰 옵션 설정
  const observerOptions = {
    root: null, // 브라우저 뷰포트를 기준
    rootMargin: '0px',
    threshold: 0.15 // 요소가 15% 정도 보일 때 애니메이션 시작
  };

  // 요소 관찰자 정의
  const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      // 뷰포트 진입 시 active 클래스 추가
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        // 한 번 보여진 후에는 더 이상 관찰하지 않도록 해제 가능 (원하는 경우)
        // observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  // 모든 scroll-reveal 대상 요소들을 관찰자에 등록
  const revealElements = document.querySelectorAll('.scroll-reveal');
  revealElements.forEach(el => observer.observe(el));


  // ==========================================
  // 5. 핵심 비즈니스 로직 (번호 생성 함수)
  // ==========================================

  /**
   * 토스트 메시지를 표시하는 유틸리티 함수
   * @param {string} text - 띄워줄 알림 내용
   */
  function showToast(text) {
    toastMessage.textContent = text;
    toastMessage.classList.add('show');
    
    // 3초 후 토스트 닫기
    setTimeout(() => {
      toastMessage.classList.remove('show');
    }, 3000);
  }

  /**
   * 쉼표 구분 값을 숫자로 변환하여 배열로 정제해주는 함수
   * @param {string} inputVal - 입력 필드 값
   * @returns {number[]} 숫자 배열
   */
  function parseFilterInput(inputVal) {
    if (!inputVal.trim()) return [];
    return inputVal.split(',')
      .map(item => parseInt(item.trim(), 10))
      .filter(num => !isNaN(num) && num >= 1 && num <= 45);
  }

  /**
   * 로또 번호 자동 생성 실행 함수
   */
  function generateLottoNumbers() {
    // 1) 필터 인풋 파싱
    const includeNums = parseFilterInput(inputInclude.value);
    const excludeNums = parseFilterInput(inputExclude.value);
    const useBonus = optBonus.checked;
    const balancedOE = optBalancedOE.checked;

    // 2) 유효성 검증
    // 포함 번호가 3개를 초과하는지 체크
    if (includeNums.length > 3) {
      showToast('⚠️ 필수 포함 번호는 최대 3개까지만 가능합니다.');
      return;
    }

    // 포함 번호와 제외 번호에 중복되는 숫자가 있는지 체크
    const intersection = includeNums.filter(x => excludeNums.includes(x));
    if (intersection.length > 0) {
      showToast(`⚠️ 포함 번호와 제외 번호에 겹치는 수(${intersection.join(', ')})가 있습니다.`);
      return;
    }

    // 제외하고 남은 숫자의 총량이 부족한지 체크
    // 기본 로또에 필요한 숫자는 6개(또는 보너스까지 7개)
    const neededCount = useBonus ? 7 : 6;
    const availableNumbers = [];
    for (let i = 1; i <= 45; i++) {
      if (!excludeNums.includes(i)) {
        availableNumbers.push(i);
      }
    }

    if (availableNumbers.length < neededCount) {
      showToast('⚠️ 제외 번호가 너무 많아 로또 번호를 생성할 수 없습니다.');
      return;
    }

    // 3) 번호 추출 (옵션 조건에 따라 생성 루프 돌리기)
    let finalNumbers = [];
    let finalBonus = null;
    let attempts = 0;
    const MAX_ATTEMPTS = 1000; // 무한루프 방지용 안전 장치

    while (attempts < MAX_ATTEMPTS) {
      attempts++;
      
      // 임시 풀 복사
      let currentPool = [...availableNumbers];
      let selectedList = [...includeNums];

      // 이미 선택된(포함된) 번호들은 풀에서 제거
      selectedList.forEach(num => {
        const idx = currentPool.indexOf(num);
        if (idx !== -1) currentPool.splice(idx, 1);
      });

      // 일반 번호 6개를 다 채울 때까지 무작위 추가
      while (selectedList.length < 6) {
        if (currentPool.length === 0) break;
        const randomIdx = Math.floor(Math.random() * currentPool.length);
        const randomNum = currentPool.splice(randomIdx, 1)[0];
        selectedList.push(randomNum);
      }

      // 번호 정렬 (오름차순)
      selectedList.sort((a, b) => a - b);

      // 홀짝 균형 조건 검사
      if (balancedOE) {
        const oddCount = selectedList.filter(n => n % 2 !== 0).length;
        const evenCount = 6 - oddCount;
        
        // 홀짝 비율이 균형적인 조합(3:3, 2:4, 4:2)인지 검증
        // 홀수 개수가 2개, 3개, 4개인 경우가 이에 부합함
        if (oddCount !== 2 && oddCount !== 3 && oddCount !== 4) {
          continue; // 조건 만족하지 않으면 다시 처음부터 추출
        }
      }

      // 최종 선정 완료
      finalNumbers = selectedList;

      // 보너스 번호 생성 (필요한 경우)
      if (useBonus) {
        // 이미 6개 뽑아간 번호 제외하고 보너스 1개 추출
        let bonusPool = currentPool.filter(n => !finalNumbers.includes(n));
        if (bonusPool.length > 0) {
          const randomIdx = Math.floor(Math.random() * bonusPool.length);
          finalBonus = bonusPool[randomIdx];
        }
      }

      break; // 모든 조건을 통과했으므로 루프 탈출
    }

    // 안전장치 한계 도달 시 처리
    if (attempts >= MAX_ATTEMPTS) {
      showToast('⚠️ 필터 조건에 부합하는 번호 조합을 찾는 과정에서 제한을 초과했습니다. 필터를 다듬어주세요.');
      return;
    }

    // 4) 로컬 상태 갱신
    currentNumbers = finalNumbers;
    currentBonusNumber = finalBonus;

    // 5) UI 렌더링 및 통계 반영
    renderBalls();
    updateStatistics();
    
    // 이력 저장 버튼 활성화
    btnSave.disabled = false;
    showToast('✨ 행운의 번호가 성공적으로 생성되었습니다!');
  }

  // ==========================================
  // 6. UI 업데이트 및 렌더링 로직
  // ==========================================

  /**
   * 번호대별로 매치되는 로또 공의 색상 클래스명을 반환합니다.
   * @param {number} num - 번호 (1 ~ 45)
   * @returns {string} 클래스명
   */
  function getBallClass(num) {
    if (num >= 1 && num <= 10) return 'ball-1';
    if (num >= 11 && num <= 20) return 'ball-11';
    if (num >= 21 && num <= 30) return 'ball-21';
    if (num >= 31 && num <= 40) return 'ball-31';
    return 'ball-41';
  }

  /**
   * 생성된 번호를 화면에 공 모양으로 표시하는 함수 (화려한 팝업 애니메이션 딜레이 포함)
   */
  function renderBalls() {
    lottoBallsContainer.innerHTML = ''; // 초기화
    
    // 일반 번호 6개 렌더링
    currentNumbers.forEach((num, index) => {
      const ball = document.createElement('div');
      ball.className = `ball ${getBallClass(num)}`;
      ball.textContent = num;
      // 공이 순차적으로 부드럽게 튀어나오도록 딜레이 지정
      ball.style.animationDelay = `${index * 0.1}s`;
      lottoBallsContainer.appendChild(ball);
    });

    // 보너스 번호가 활성화된 경우 추가 렌더링
    if (optBonus.checked && currentBonusNumber !== null) {
      bonusContainer.style.display = 'block';
      
      const bonusBall = document.createElement('div');
      bonusBall.className = `ball bonus-ball ${getBallClass(currentBonusNumber)}`;
      bonusBall.textContent = currentBonusNumber;
      // 가장 마지막에 생성되도록 딜레이 설정
      bonusBall.style.animationDelay = `${6 * 0.1}s`;
      lottoBallsContainer.appendChild(bonusBall);
    } else {
      bonusContainer.style.display = 'none';
    }
  }

  /**
   * 생성된 번호의 실시간 분석 통계를 계산하고 시각화하는 함수
   */
  function updateStatistics() {
    if (currentNumbers.length === 0) return;

    // 1) 홀짝 비율 연산
    const oddCount = currentNumbers.filter(num => num % 2 !== 0).length;
    const evenCount = 6 - oddCount;
    statOE.textContent = `${oddCount} : ${evenCount}`;
    
    // 게이지 비율 반영 (전체 6개 중 짝수 비율로 퍼센트 계산)
    const evenPercent = (evenCount / 6) * 100;
    barOE.style.width = `${evenPercent}%`;

    // 2) 총합 연산
    const sum = currentNumbers.reduce((acc, curr) => acc + curr, 0);
    statSum.textContent = sum;
    
    // 총합 게이지 위치 계산 (이론상 최소값 21부터 최대값 255 사이)
    const sumPercent = ((sum - 21) / (255 - 21)) * 100;
    barSum.style.width = `${sumPercent}%`;

    // 총합 평가: 통상 로또 당첨 번호 합계가 100~175 사이에 집중되는 경향 반영
    if (sum >= 100 && sum <= 175) {
      statSumStatus.textContent = '적절한 밸런스 범위 (100 ~ 175)';
      statSumStatus.style.color = 'var(--neon-green)';
    } else {
      statSumStatus.textContent = '치우친 범위 (100 미만 또는 175 초과)';
      statSumStatus.style.color = 'var(--neon-orange)';
    }

    // 3) 번호대별 분포 연산
    const ranges = {
      '1~10': 0,
      '11~20': 0,
      '21~30': 0,
      '31~40': 0,
      '41~45': 0
    };

    currentNumbers.forEach(num => {
      if (num >= 1 && num <= 10) ranges['1~10']++;
      else if (num >= 11 && num <= 20) ranges['11~20']++;
      else if (num >= 21 && num <= 30) ranges['21~30']++;
      else if (num >= 31 && num <= 40) ranges['31~40']++;
      else ranges['41~45']++;
    });

    // 화면용 텍스트 및 뱃지 업데이트
    statRange.textContent = '구간별 발생 개수';
    statRangeBadges.innerHTML = '';
    
    // 각 구간에 해당하는 뱃지를 생성하여 삽입
    for (const [key, val] of Object.entries(ranges)) {
      if (val > 0) {
        const badge = document.createElement('span');
        badge.style.background = 'rgba(255, 255, 255, 0.08)';
        badge.style.border = '1px solid var(--card-border)';
        badge.style.padding = '0.3rem 0.8rem';
        badge.style.borderRadius = '50px';
        badge.style.fontSize = '0.8rem';
        badge.style.color = 'var(--neon-cyan)';
        badge.textContent = `${key}대: ${val}개`;
        statRangeBadges.appendChild(badge);
      }
    }
  }

  // ==========================================
  // 7. 최근 저장 이력 관련 함수
  // ==========================================

  /**
   * 현재 생성된 행운 번호 조합을 저장
   */
  function saveCurrentCombination() {
    if (currentNumbers.length === 0) return;

    // 중복 저장 방지 검증 (최신 저장값과 대조)
    if (historyList.length > 0) {
      const lastSave = historyList[0].numbers;
      const isDuplicate = currentNumbers.every((n, i) => n === lastSave[i]);
      if (isDuplicate) {
        showToast('⚠️ 이미 바로 전에 저장한 번호 조합입니다.');
        return;
      }
    }

    // 날짜 및 시각 데이터 포맷
    const now = new Date();
    const dateString = `${now.getMonth() + 1}/${now.getDate()} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    // 히스토리 오브젝트 설계
    const historyItem = {
      id: Date.now(),
      numbers: [...currentNumbers],
      bonus: currentBonusNumber,
      date: dateString
    };

    // 항상 최신 것이 맨 위에 오도록 배열 처두에 추가
    historyList.unshift(historyItem);

    // 최대 15개 이력까지만 유지 (성능 및 깔끔한 인터페이스 배려)
    if (historyList.length > 15) {
      historyList.pop();
    }

    // 스토리지 동기화 및 렌더링
    localStorage.setItem('lottoHistory', JSON.stringify(historyList));
    renderHistory();
    showToast('💾 행운의 번호 조합이 이력에 보관되었습니다!');
  }

  /**
   * 저장되어 있는 이력 리스트를 화면에 드로잉
   */
  function renderHistory() {
    // 저장된 것이 없으면 안내 문구 활성화
    if (historyList.length === 0) {
      noHistoryMsg.style.display = 'block';
      historyContainer.querySelectorAll('.history-item').forEach(item => item.remove());
      return;
    }

    noHistoryMsg.style.display = 'none';
    
    // 구형 노드들 클리어 후 다시 작성
    historyContainer.querySelectorAll('.history-item').forEach(item => item.remove());

    historyList.forEach(item => {
      const itemEl = document.createElement('div');
      itemEl.className = 'history-item';
      
      // 공들을 감쌀 래퍼
      const numbersWrapper = document.createElement('div');
      numbersWrapper.className = 'history-numbers';

      // 6개 기본 공 그리기
      item.numbers.forEach(num => {
        const miniBall = document.createElement('div');
        miniBall.className = `history-ball ${getBallClass(num)}`;
        miniBall.textContent = num;
        numbersWrapper.appendChild(miniBall);
      });

      // 보너스볼이 담긴 데이터였던 경우 보너스 미니볼 추가
      if (item.bonus !== null) {
        const plusSign = document.createElement('span');
        plusSign.textContent = '+';
        plusSign.style.color = 'var(--text-secondary)';
        plusSign.style.fontWeight = '800';
        plusSign.style.margin = '0 0.2rem';
        numbersWrapper.appendChild(plusSign);

        const miniBonusBall = document.createElement('div');
        miniBonusBall.className = `history-ball bonus-ball ${getBallClass(item.bonus)}`;
        miniBonusBall.textContent = item.bonus;
        numbersWrapper.appendChild(miniBonusBall);
      }

      // 우측 정보란 (날짜 & 삭제버튼)
      const infoWrapper = document.createElement('div');
      infoWrapper.className = 'history-info';

      const dateEl = document.createElement('span');
      dateEl.className = 'history-date';
      dateEl.textContent = item.date;

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'delete-btn';
      deleteBtn.innerHTML = '<i class="fa-regular fa-trash-can"></i>';
      deleteBtn.setAttribute('title', '이 항목 삭제');
      deleteBtn.addEventListener('click', () => {
        deleteHistoryItem(item.id);
      });

      infoWrapper.appendChild(dateEl);
      infoWrapper.appendChild(deleteBtn);

      itemEl.appendChild(numbersWrapper);
      itemEl.appendChild(infoWrapper);

      historyContainer.appendChild(itemEl);
    });
  }

  /**
   * 단일 저장 항목 지우기
   * @param {number} id - 고유 타임스탬프 아이디
   */
  function deleteHistoryItem(id) {
    historyList = historyList.filter(item => item.id !== id);
    localStorage.setItem('lottoHistory', JSON.stringify(historyList));
    renderHistory();
    showToast('🗑️ 선택한 기록을 삭제했습니다.');
  }

  /**
   * 전체 저장 이력 초기화
   */
  function clearAllHistory() {
    if (historyList.length === 0) return;
    
    // 사용자 안전성 우선 확인창 (브라우저 Confirm)
    if (confirm('최근 생성된 모든 로또 번호 저장 이력을 삭제하시겠습니까?')) {
      historyList = [];
      localStorage.removeItem('lottoHistory');
      renderHistory();
      showToast('💥 모든 저장 기록이 말끔히 정리되었습니다.');
    }
  }


  // ==========================================
  // 8. 이벤트 바인딩 (이벤트 리스너 등록)
  // ==========================================
  
  // 번호 생성 버튼
  btnGenerate.addEventListener('click', generateLottoNumbers);

  // 현재 번호 이력 저장 버튼
  btnSave.addEventListener('click', saveCurrentCombination);

  // 이력 전체 제거 버튼
  btnClearHistory.addEventListener('click', clearAllHistory);

  // 키보드로 필터 입력 창 엔터 시 바로 생성 연동
  [inputInclude, inputExclude].forEach(el => {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        generateLottoNumbers();
      }
    });
  });

});
