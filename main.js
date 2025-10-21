/* ========================================
   支出記録アプリ - メインJavaScript
   ======================================== */

// ========================================
// グローバル変数と定数
// ========================================

// localStorageのキー定義
const STORAGE_KEYS = {
    EXPENSES: 'expense_tracker_expenses',
    CATEGORIES: 'expense_tracker_categories',
    SETTINGS: 'expense_tracker_settings'
};

// カテゴリマッピング（IDから表示名への変換）
const CATEGORY_MAP = {
    'category_001': '🍽️ 食費',
    'category_002': '🚌 交通',
    'category_003': '🎬 娯楽',
    'category_004': '📝 その他'
};

// 現在の検索条件（グローバル変数）
let currentSearchFilters = {
    category: '',
    period: '',
    amount: ''
};

// ========================================
// データ操作関数
// ========================================

/**
 * 支出データを保存する
 * @param {Object} expense - 保存する支出データ
 * @returns {Object} 保存された支出データ（ID付き）
 */
function saveExpense(expense) {
    try {
        // 既存の支出データを取得
        const expenses = getExpenses();
        
        // 新しい支出データを作成（IDとタイムスタンプを追加）
        const newExpense = {
            ...expense,
            id: generateId(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        // 配列に追加
        expenses.push(newExpense);
        
        // localStorageに保存
        localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
        
        console.log('支出データを保存しました:', newExpense);
        return newExpense;
    } catch (error) {
        console.error('支出データの保存に失敗しました:', error);
        throw error;
    }
}

/**
 * 支出データを取得する
 * @returns {Array} 支出データの配列
 */
function getExpenses() {
    try {
        const data = localStorage.getItem(STORAGE_KEYS.EXPENSES);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error('支出データの取得に失敗しました:', error);
        return [];
    }
}

/**
 * 支出データを削除する
 * @param {string} id - 削除する支出のID
 * @returns {boolean} 削除に成功したかどうか
 */
function deleteExpense(id) {
    try {
        const expenses = getExpenses();
        const filteredExpenses = expenses.filter(expense => expense.id !== id);
        
        // 削除前後で配列の長さが変わったかチェック
        const wasDeleted = filteredExpenses.length < expenses.length;
        
        if (wasDeleted) {
            localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(filteredExpenses));
            console.log('支出データを削除しました:', id);
        }
        
        return wasDeleted;
    } catch (error) {
        console.error('支出データの削除に失敗しました:', error);
        return false;
    }
}

/**
 * カテゴリデータを取得する
 * @returns {Array} カテゴリデータの配列
 */
function getCategories() {
    try {
        const data = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error('カテゴリデータの取得に失敗しました:', error);
        return [];
    }
}

/**
 * 合計金額を計算する
 * @returns {number} 全支出の合計金額
 */
function getTotalAmount() {
    try {
        const expenses = getExpenses();
        return expenses.reduce((total, expense) => total + (expense.amount || 0), 0);
    } catch (error) {
        console.error('合計金額の計算に失敗しました:', error);
        return 0;
    }
}

/**
 * 支出データを検索する（プルダウン条件による検索）
 * @param {Object} filters - 検索条件オブジェクト
 * @returns {Array} 検索結果の支出データ配列
 */
function searchExpenses(filters) {
    try {
        const expenses = getExpenses();
        
        // フィルターが空の場合は全データを返す
        if (!filters || (!filters.category && !filters.period && !filters.amount)) {
            return expenses;
        }
        
        return expenses.filter(expense => {
            // カテゴリフィルター
            if (filters.category && expense.categoryId !== filters.category) {
                return false;
            }
            
            // 期間フィルター
            if (filters.period) {
                const expenseDate = new Date(expense.date);
                const today = new Date();
                const todayStr = today.toISOString().split('T')[0];
                
                switch (filters.period) {
                    case 'today':
                        if (expense.date !== todayStr) return false;
                        break;
                    case 'week':
                        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
                        if (expenseDate < weekAgo) return false;
                        break;
                    case 'month':
                        const monthAgo = new Date(today.getFullYear(), today.getMonth(), 1);
                        if (expenseDate < monthAgo) return false;
                        break;
                    case 'year':
                        const yearAgo = new Date(today.getFullYear(), 0, 1);
                        if (expenseDate < yearAgo) return false;
                        break;
                }
            }
            
            // 金額範囲フィルター
            if (filters.amount) {
                const amount = Number(expense.amount);
                switch (filters.amount) {
                    case '0-500':
                        if (amount < 0 || amount > 500) return false;
                        break;
                    case '500-1000':
                        if (amount < 500 || amount > 1000) return false;
                        break;
                    case '1000-3000':
                        if (amount < 1000 || amount > 3000) return false;
                        break;
                    case '3000-5000':
                        if (amount < 3000 || amount > 5000) return false;
                        break;
                    case '5000+':
                        if (amount < 5000) return false;
                        break;
                }
            }
            
            return true;
        });
    } catch (error) {
        console.error('支出データの検索に失敗しました:', error);
        return [];
    }
}

/**
 * 支出データのバリデーション
 * @param {Object} expense - バリデーションする支出データ
 * @returns {Array} エラーメッセージの配列
 */
function validateExpense(expense) {
    const errors = [];
    
    // 日付の必須チェック
    if (!expense.date || expense.date.trim() === '') {
        errors.push('日付を入力してください');
    }
    
    // 金額の必須チェック
    if (!expense.amount || expense.amount === '') {
        errors.push('金額を入力してください');
    } else {
        // 金額の数値チェック
        const amount = Number(expense.amount);
        if (isNaN(amount)) {
            errors.push('金額は数値で入力してください');
        } else if (amount < 0) {
            errors.push('金額は0以上で入力してください');
        }
    }
    
    // カテゴリの必須チェック
    if (!expense.categoryId || expense.categoryId.trim() === '') {
        errors.push('カテゴリを選択してください');
    }
    
    return errors;
}

/**
 * ユニークなIDを生成する
 * @returns {string} 生成されたID
 */
function generateId() {
    return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// ========================================
// UI操作関数
// ========================================

/**
 * 合計金額の表示を更新する
 */
function updateTotalDisplay() {
    try {
        const total = getTotalAmount();
        const totalElement = document.getElementById('total-amount');
        
        if (totalElement) {
            totalElement.textContent = `合計: ¥${total.toLocaleString()}`;
            console.log('合計金額を更新しました:', total);
        }
    } catch (error) {
        console.error('合計金額の表示更新に失敗しました:', error);
    }
}

/**
 * 支出一覧の表示を更新する
 */
function updateExpenseList() {
    try {
        const tbody = document.getElementById('expense-list');
        const noDataElement = document.getElementById('no-data');
        
        if (!tbody) {
            console.error('支出一覧のテーブル要素が見つかりません');
            return;
        }
        
        // 検索結果を取得
        const expenses = searchExpenses(currentSearchFilters);
        
        // テーブルをクリア
        tbody.innerHTML = '';
        
        if (expenses.length === 0) {
            // データが無い場合の表示
            if (noDataElement) {
                noDataElement.style.display = 'block';
            }
            console.log('表示する支出データがありません');
            return;
        }
        
        // データが有る場合は「データなし」表示を隠す
        if (noDataElement) {
            noDataElement.style.display = 'none';
        }
        
        // 日付順（新しい順）でソート
        expenses.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        // 各行を作成して追加
        expenses.forEach(expense => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${expense.date}</td>
                <td>${CATEGORY_MAP[expense.categoryId] || expense.categoryId}</td>
                <td>¥${Number(expense.amount).toLocaleString()}</td>
                <td>${expense.memo || ''}</td>
                <td>
                    <button onclick="deleteExpenseById('${expense.id}')" class="delete-btn">削除</button>
                </td>
            `;
            tbody.appendChild(row);
        });
        
        console.log('支出一覧を更新しました:', expenses.length, '件');
    } catch (error) {
        console.error('支出一覧の表示更新に失敗しました:', error);
    }
}

/**
 * 支出を削除する（UI連動）
 * @param {string} id - 削除する支出のID
 */
function deleteExpenseById(id) {
    try {
        // 確認ダイアログを表示
        if (confirm('この支出を削除しますか？')) {
            // 削除を実行
            if (deleteExpense(id)) {
                // UIを更新
                updateExpenseList();
                updateTotalDisplay();
                
                // 成功メッセージ（オプション）
                console.log('支出を削除しました:', id);
            } else {
                alert('削除に失敗しました。');
            }
        }
    } catch (error) {
        console.error('支出の削除に失敗しました:', error);
        alert('削除中にエラーが発生しました。');
    }
}

/**
 * エラーメッセージを表示する
 * @param {string} message - 表示するエラーメッセージ
 */
function showError(message) {
    try {
        const errorElement = document.getElementById('error-message');
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.style.display = 'block';
            console.log('エラーメッセージを表示しました:', message);
        }
    } catch (error) {
        console.error('エラーメッセージの表示に失敗しました:', error);
    }
}

/**
 * エラーメッセージを非表示にする
 */
function hideError() {
    try {
        const errorElement = document.getElementById('error-message');
        if (errorElement) {
            errorElement.style.display = 'none';
        }
    } catch (error) {
        console.error('エラーメッセージの非表示に失敗しました:', error);
    }
}

/**
 * フォームをリセットする
 */
function resetForm() {
    try {
        const form = document.getElementById('expense-form');
        if (form) {
            form.reset();
            hideError();
            console.log('フォームをリセットしました');
        }
    } catch (error) {
        console.error('フォームのリセットに失敗しました:', error);
    }
}

// ========================================
// イベントハンドラー
// ========================================

/**
 * フォーム送信時の処理
 * @param {Event} event - フォーム送信イベント
 */
function handleFormSubmit(event) {
    try {
        // デフォルトの送信動作を防止
        event.preventDefault();
        
        // エラーメッセージを非表示にする
        hideError();
        
        // フォームデータを取得
        const formData = new FormData(event.target);
        const expense = {
            date: formData.get('date'),
            categoryId: formData.get('category'),
            amount: Number(formData.get('amount')),
            memo: formData.get('memo')
        };
        
        console.log('フォーム送信データ:', expense);
        
        // バリデーション
        const errors = validateExpense(expense);
        if (errors.length > 0) {
            showError(errors.join('\n'));
            return;
        }
        
        // データを保存
        saveExpense(expense);
        
        // UIを更新
        updateExpenseList();
        updateTotalDisplay();
        
        // フォームをリセット
        resetForm();
        
        // 成功メッセージ（オプション）
        console.log('支出を追加しました:', expense);
        
    } catch (error) {
        console.error('フォーム送信処理に失敗しました:', error);
        showError('データの保存中にエラーが発生しました。');
    }
}

/**
 * 検索ボタンクリック時の処理
 */
function handleSearch() {
    try {
        // 検索条件を取得
        const categorySelect = document.getElementById('search-category');
        const periodSelect = document.getElementById('search-period');
        const amountSelect = document.getElementById('search-amount');
        
        if (categorySelect && periodSelect && amountSelect) {
            currentSearchFilters = {
                category: categorySelect.value,
                period: periodSelect.value,
                amount: amountSelect.value
            };
            
            updateExpenseList();
            console.log('検索を実行しました:', currentSearchFilters);
        }
    } catch (error) {
        console.error('検索処理に失敗しました:', error);
    }
}

/**
 * 検索クリアボタンクリック時の処理
 */
function handleClearSearch() {
    try {
        // 検索条件をクリア
        const categorySelect = document.getElementById('search-category');
        const periodSelect = document.getElementById('search-period');
        const amountSelect = document.getElementById('search-amount');
        
        if (categorySelect && periodSelect && amountSelect) {
            categorySelect.value = '';
            periodSelect.value = '';
            amountSelect.value = '';
            
            currentSearchFilters = {
                category: '',
                period: '',
                amount: ''
            };
            
            updateExpenseList();
            console.log('検索をクリアしました');
        }
    } catch (error) {
        console.error('検索クリア処理に失敗しました:', error);
    }
}

// ========================================
// 初期化処理
// ========================================

/**
 * アプリケーションの初期化
 */
function initializeApp() {
    try {
        console.log('支出記録アプリを初期化しています...');
        
        // デフォルトカテゴリを設定（初回のみ）
        const categories = getCategories();
        if (categories.length === 0) {
            const defaultCategories = [
                { id: 'category_001', name: '食費', color: '#FF6B6B', icon: '🍽️', order: 1, isActive: true },
                { id: 'category_002', name: '交通', color: '#4ECDC4', icon: '🚌', order: 2, isActive: true },
                { id: 'category_003', name: '娯楽', color: '#45B7D1', icon: '🎬', order: 3, isActive: true },
                { id: 'category_004', name: 'その他', color: '#96CEB4', icon: '📝', order: 4, isActive: true }
            ];
            localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(defaultCategories));
            console.log('デフォルトカテゴリを設定しました');
        }
        
        // イベントリスナーを設定
        const form = document.getElementById('expense-form');
        if (form) {
            form.addEventListener('submit', handleFormSubmit);
            console.log('フォームイベントリスナーを設定しました');
        }
        
        const searchBtn = document.getElementById('search-btn');
        if (searchBtn) {
            searchBtn.addEventListener('click', handleSearch);
            console.log('検索ボタンイベントリスナーを設定しました');
        }
        
        const clearBtn = document.getElementById('clear-search');
        if (clearBtn) {
            clearBtn.addEventListener('click', handleClearSearch);
            console.log('クリアボタンイベントリスナーを設定しました');
        }
        
        // 検索プルダウンの変更時の自動検索（オプション）
        const searchSelects = ['search-category', 'search-period', 'search-amount'];
        searchSelects.forEach(selectId => {
            const selectElement = document.getElementById(selectId);
            if (selectElement) {
                selectElement.addEventListener('change', handleSearch);
            }
        });
        console.log('検索プルダウンイベントリスナーを設定しました');
        
        // 初期表示を更新
        updateTotalDisplay();
        updateExpenseList();
        
        console.log('支出記録アプリの初期化が完了しました');
        
    } catch (error) {
        console.error('アプリケーションの初期化に失敗しました:', error);
        alert('アプリケーションの初期化中にエラーが発生しました。');
    }
}

// ========================================
// ページ読み込み完了時の処理
// ========================================

// DOMが完全に読み込まれた後に初期化を実行
document.addEventListener('DOMContentLoaded', initializeApp);

// ページが表示された時にも初期化を実行（念のため）
window.addEventListener('load', function() {
    console.log('ページが完全に読み込まれました');
    // 既に初期化済みの場合は何もしない
    if (document.getElementById('expense-form')) {
        console.log('アプリケーションは既に初期化済みです');
    }
});

// ========================================
// デバッグ用関数（開発時のみ使用）
// ========================================

/**
 * 全データをクリアする（デバッグ用）
 */
function clearAllData() {
    if (confirm('全データを削除しますか？この操作は元に戻せません。')) {
        localStorage.removeItem(STORAGE_KEYS.EXPENSES);
        localStorage.removeItem(STORAGE_KEYS.CATEGORIES);
        localStorage.removeItem(STORAGE_KEYS.SETTINGS);
        location.reload();
    }
}

/**
 * データをコンソールに出力する（デバッグ用）
 */
function debugData() {
    console.log('=== デバッグ情報 ===');
    console.log('支出データ:', getExpenses());
    console.log('カテゴリデータ:', getCategories());
    console.log('合計金額:', getTotalAmount());
    console.log('現在の検索条件:', currentSearchFilters);
}
