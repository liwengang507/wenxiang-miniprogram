const config = require('../config');
exports.send = payload => new Promise((resolve, reject) => {
  if (!wx.cloud || !config.cloudEnv) {
    reject(new Error('云端解卦尚未连接。卦象和原典可先查看，连接云开发环境后即可解读并追问。'));
    return;
  }
  wx.cloud.callFunction({
    name:config.conversationFunction,config:{env:config.cloudEnv},
    data:{prompt:payload.question,parameters:{kind:payload.kind,sessionId:payload.sessionId,context:payload.context || {},values:payload.values,history:payload.apiMessages || []}},
    success(response) {
      if (response.result && response.result.ok && typeof response.result.answer === 'string' && response.result.answer.trim()) resolve(response.result);
      else {
        const notes={NOT_CONFIGURED:'云端解卦服务尚未配置完成，可先查看卦意参考与原典。',MODEL_AUTH:'解卦服务暂不可用，请稍后再试。此卦已保留。',MODEL_BUSY:'模型服务触发频率限制，请稍后重试；本次问题和上下文已保留，不计入追问次数。',MODEL_QUOTA:'模型服务额度不足，需由管理员检查服务账户余额或额度。本次追问已保留，不计入次数。',MODEL_TIMEOUT:'这次解读等待较久，请重新尝试。此卦和问题已保留。',MODEL_INCOMPLETE:'这次解读未能完整生成，请重试，不计入追问次数。'};
        notes.FOLLOWUP_LIMIT='三轮追问已完成，本次问答已保留。';
        notes.READING_REQUIRED='请先完成本次解读，再继续追问。';
        const storage=response.result && response.result.storage;
        notes.STORE_FAILED='问卦原始记录暂未保存，本次未调用模型。'+(storage?'失败位置：'+storage.stage+'；错误码：'+storage.code+'。':'请检查云函数日志。');
        const error=new Error(notes[response.result && response.result.code] || '暂时未能得到回答，请稍后重试。本次卦象和问题已保留。');
        error.retryAfter=Number(response.result && response.result.retryAfter)||0;
        reject(error);
      }
    },
    fail() { reject(new Error('对话连接未完成，请重试。本次问题已保留，不计入追问次数。')); }
  });
});
