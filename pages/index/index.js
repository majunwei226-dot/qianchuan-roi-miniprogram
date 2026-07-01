var defaults = {
  price: "",
  cost: "",
  platformRate: "",
  refundRate: "",
  otherCost: "",
  targetProfitRate: "",
  creatorTargetProfitRate: "",
  commissionRate: "",
  withdrawRate: ""
}

Page({
  data: {
    mode: "merchant",
    modeName: "商家端",
    viewName: "calculate",
    calcViewClass: "active",
    historyViewClass: "",
    shareViewClass: "",
    showCalcView: true,
    showHistoryView: false,
    showShareView: false,
    merchantClass: "active",
    creatorClass: "",
    showCreator: false,
    showMerchantFields: true,
    targetRateLabel: "目标净利率 %",
    price: defaults.price,
    cost: defaults.cost,
    platformRate: defaults.platformRate,
    refundRate: defaults.refundRate,
    otherCost: defaults.otherCost,
    targetProfitRate: defaults.targetProfitRate,
    creatorTargetProfitRate: defaults.creatorTargetProfitRate,
    commissionRate: defaults.commissionRate,
    withdrawRate: defaults.withdrawRate,
    m1Label: "投前利润",
    m1Value: "¥0.00",
    m1Note: "",
    m1Status: "good",
    m2Label: "保本可投",
    m2Value: "¥0.00",
    m2Note: "",
    m2Status: "",
    m3Label: "目标可投",
    m3Value: "¥0.00",
    m3Note: "",
    m3Status: "good",
    m4Label: "目标 ROI",
    m4Value: "0.00",
    m4Note: "",
    showM5: true,
    m5Label: "保本 ROI",
    m5Value: "0.00",
    m5Note: "",
    advice: "",
    histories: [],
    hasHistory: false,
    noHistory: true,
    showAddTip: false,
    addTipStyle: "",
    addTipArrowStyle: ""
  },
  onLoad: function () {
    this.initAddTip()
    this.loadHistory()
    this.calculate()
  },
  initAddTip: function () {
    var windowWidth = 375
    var menuRect = null
    try {
      if (wx.getWindowInfo) {
        windowWidth = wx.getWindowInfo().windowWidth || windowWidth
      } else {
        windowWidth = wx.getSystemInfoSync().windowWidth || windowWidth
      }
      menuRect = wx.getMenuButtonBoundingClientRect()
    } catch (error) {}
    var right = 12
    // 对准胶囊左侧的“···”按钮，而不是整个胶囊的中心。
    var moreButtonCenter = menuRect ? menuRect.left + menuRect.width * 0.25 : windowWidth - 78
    var arrowRight = Math.max(24, windowWidth - moreButtonCenter - right - 7)
    this.setData({
      showAddTip: true,
      addTipArrowStyle: "right:" + arrowRight + "px;"
    })
  },
  closeAddTip: function () {
    this.setData({ showAddTip: false })
  },
  onShareAppMessage: function () {
    return {
      title: "商品 ROI 计算器，快速测算成本收益",
      path: "/pages/index/index"
    }
  },
  switchView: function (event) {
    var viewName = event.currentTarget.dataset.view
    this.setData({
      viewName: viewName,
      calcViewClass: viewName === "calculate" ? "active" : "",
      historyViewClass: viewName === "history" ? "active" : "",
      shareViewClass: viewName === "share" ? "active" : "",
      showCalcView: viewName === "calculate",
      showHistoryView: viewName === "history",
      showShareView: viewName === "share"
    })
    if (viewName === "history") {
      this.loadHistory()
    }
  },
  switchMode: function (event) {
    var mode = event.currentTarget.dataset.mode
    this.setData({
      mode: mode,
      modeName: mode === "creator" ? "达人端" : "商家端",
      merchantClass: mode === "merchant" ? "active" : "",
      creatorClass: mode === "creator" ? "active" : "",
      showCreator: mode === "creator",
      showMerchantFields: mode === "merchant",
      targetRateLabel: mode === "creator" ? "目标利润率 %（选填）" : "目标净利率 %"
    })
    this.calculate()
  },
  onInput: function (event) {
    var key = event.currentTarget.dataset.key
    var value = this.normalizeDecimalInput(event.detail.value)
    var update = {}
    // 输入阶段保留字符串，避免输入 "1." 时被 Number 立即转成 1，
    // 导致小数点消失；参与计算时再统一转换为数字。
    update[key] = value
    this.setData(update)
    this.calculate()
    return value
  },
  normalizeDecimalInput: function (value) {
    var text = String(value == null ? "" : value)
      .replace(/[。．，,]/g, ".")
      .replace(/[^\d.]/g, "")
    var dotIndex = text.indexOf(".")
    if (dotIndex !== -1) {
      text = text.slice(0, dotIndex + 1) + text.slice(dotIndex + 1).replace(/\./g, "")
    }
    if (text.charAt(0) === ".") {
      text = "0" + text
    }
    return text
  },
  money: function (value) {
    return "¥" + Number(value || 0).toFixed(2)
  },
  pct: function (value) {
    return Number(value || 0).toFixed(1) + "%"
  },
  base: function () {
    var price = Number(this.data.price || 0)
    var cost = Number(this.data.cost || 0)
    var refundRate = Number(this.data.refundRate || 0) / 100
    var platformRate = Number(this.data.platformRate || 0) / 100
    var otherCost = Number(this.data.otherCost || 0)
    var targetProfitRate = Number(this.data.targetProfitRate || 0) / 100
    var income = price * (1 - refundRate)
    var platformFee = income * platformRate
    var targetProfit = price * targetProfitRate
    var profit = income - cost - platformFee - otherCost
    return {
      price: price,
      income: income,
      targetProfit: targetProfit,
      targetProfitRate: targetProfitRate,
      profit: profit
    }
  },
  calculate: function () {
    var data = this.base()
    if (this.data.mode === "creator") {
      this.creator(data)
    } else {
      this.merchant(data)
    }
  },
  startCalculate: function () {
    this.calculate()
    wx.showToast({
      title: "计算完成",
      icon: "success"
    })
  },
  saveCalculation: function () {
    var that = this
    this.calculate()
    wx.showModal({
      title: "保存测算",
      content: "",
      editable: true,
      placeholderText: "请输入商品名称",
      confirmText: "保存",
      success: function (result) {
        if (!result.confirm) {
          return
        }
        var title = String(result.content || "").trim()
        if (!title) {
          wx.showToast({
            title: "请输入商品名称",
            icon: "none"
          })
          return
        }
        that.saveHistory(title.slice(0, 30))
        wx.showToast({
          title: "已保存测算",
          icon: "success"
        })
      }
    })
  },
  loadHistory: function () {
    var histories = []
    try {
      histories = wx.getStorageSync("roi_histories") || []
    } catch (error) {
      histories = []
    }
    this.setData({
      histories: histories,
      hasHistory: histories.length > 0,
      noHistory: histories.length === 0
    })
  },
  saveHistory: function (title) {
    var histories = []
    try {
      histories = wx.getStorageSync("roi_histories") || []
    } catch (error) {
      histories = []
    }
    histories.unshift({
      id: String(new Date().getTime()),
      title: title,
      time: this.formatTime(new Date()),
      modeName: this.data.modeName,
      price: this.money(this.data.price),
      mainLabel: this.data.m1Label,
      mainValue: this.data.m1Value,
      roiLabel: this.data.m2Label,
      roiValue: this.data.m2Value,
      advice: this.data.advice
    })
    histories = histories.slice(0, 20)
    try {
      wx.setStorageSync("roi_histories", histories)
    } catch (error) {}
    this.setData({
      histories: histories,
      hasHistory: histories.length > 0,
      noHistory: histories.length === 0
    })
  },
  clearHistory: function () {
    try {
      wx.removeStorageSync("roi_histories")
    } catch (error) {}
    this.setData({
      histories: [],
      hasHistory: false,
      noHistory: true
    })
  },
  formatTime: function (date) {
    var month = date.getMonth() + 1
    var day = date.getDate()
    var hour = date.getHours()
    var minute = date.getMinutes()
    return month + "月" + day + "日 " + this.pad(hour) + ":" + this.pad(minute)
  },
  pad: function (value) {
    return value < 10 ? "0" + value : String(value)
  },
  merchant: function (data) {
    var breakEvenAd = Math.max(0, data.profit)
    var targetAd = Math.max(0, data.profit - data.targetProfit)
    var breakEvenRoi = breakEvenAd > 0 ? data.price / breakEvenAd : 0
    var targetRoi = targetAd > 0 ? data.price / targetAd : 0
    var ok = targetAd > 0
    this.setData({
      showM5: true,
      m1Label: "保本 ROI",
      m1Value: breakEvenRoi ? breakEvenRoi.toFixed(2) : "不可投",
      m1Note: "刚好不亏的最低 ROI",
      m1Status: "",
      m2Label: "目标 ROI",
      m2Value: targetRoi ? targetRoi.toFixed(2) : "不可投",
      m2Note: "保留目标净利的 ROI",
      m2Status: "",
      m3Label: "投前利润",
      m3Value: this.money(data.profit),
      m3Note: "不含推广预算",
      m3Status: data.profit >= 0 ? "good" : "bad",
      m4Label: "保本可投",
      m4Value: this.money(breakEvenAd),
      m4Note: "单单最多投这么多不亏",
      m5Label: "目标可投",
      m5Value: this.money(targetAd),
      m5Note: "保留 " + this.pct(data.targetProfitRate * 100) + " 净利",
      advice: ok ? "当前商品有预算空间，目标 ROI 建议不低于 " + targetRoi.toFixed(2) + "。" : "当前没有预算空间，建议先降低成本、退货率或调整售价。"
    })
  },
  creator: function (data) {
    var commissionRate = Number(this.data.commissionRate || 0) / 100
    var withdrawRate = Number(this.data.withdrawRate || 0) / 100
    var creatorTargetProfitRate = Number(this.data.creatorTargetProfitRate || 0) / 100
    var commissionIncome = data.income * commissionRate
    var withdrawFee = commissionIncome * withdrawRate
    var targetProfit = commissionIncome * creatorTargetProfitRate
    var breakEvenAd = Math.max(0, commissionIncome - withdrawFee)
    var targetAd = Math.max(0, commissionIncome - withdrawFee - targetProfit)
    var breakEvenRoi = breakEvenAd > 0 ? data.price / breakEvenAd : 0
    var targetRoi = targetAd > 0 ? data.price / targetAd : 0
    var ok = targetAd > 0
    this.setData({
      showM5: true,
      m1Label: "保本 ROI",
      m1Value: breakEvenRoi ? breakEvenRoi.toFixed(2) : "不可投",
      m1Note: "达人刚好不亏的最低 ROI",
      m1Status: "",
      m2Label: "目标 ROI",
      m2Value: targetRoi ? targetRoi.toFixed(2) : "不可投",
      m2Note: "保留佣金净利的 ROI",
      m2Status: "",
      m3Label: "佣金收入",
      m3Value: this.money(commissionIncome),
      m3Note: "有效成交额乘达人佣金率",
      m3Status: commissionIncome > withdrawFee ? "good" : "bad",
      m4Label: "提现手续费",
      m4Value: this.money(withdrawFee),
      m4Note: "佣金收入乘提现手续费率",
      m5Label: "目标可投",
      m5Value: this.money(targetAd),
      m5Note: "保留 " + this.pct(creatorTargetProfitRate * 100) + " 佣金留利",
      advice: ok ? "达人自行承担推广预算时，目标 ROI 建议不低于 " + targetRoi.toFixed(2) + "。如果实际 ROI 低于这个值，佣金利润会被预算消耗吃掉。" : "当前佣金收入不足以支撑推广预算，建议提高佣金率、降低退货率或降低提现手续费后再测算。"
    })
  }
})
