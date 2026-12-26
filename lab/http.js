const codes = `100 Continue 继续发送请求体
101 Switching Protocols 切换协议
102 Processing 正在处理
103 Early Hints 提前提示可预加载的资源
104 Upload Resumption Supported 支持恢复上传（临时注册）
200 OK 请求成功
201 Created 已创建资源
202 Accepted 已接受请求，处理尚未完成
203 Non-Authoritative Information 非权威信息
204 No Content 成功，无响应正文
205 Reset Content 重置内容
206 Partial Content 返回部分内容
207 Multi-Status 多状态响应
208 Already Reported 已报告
226 IM Used 已应用实例操作
300 Multiple Choices 多种选择
301 Moved Permanently 永久重定向
302 Found 临时重定向
303 See Other 参见其他资源
304 Not Modified 未修改，可使用缓存
305 Use Proxy 使用代理（已弃用）
307 Temporary Redirect 临时重定向，保留请求方法
308 Permanent Redirect 永久重定向，保留请求方法
400 Bad Request 请求有误
401 Unauthorized 未认证，缺少有效凭据
402 Payment Required 需要付款（保留）
403 Forbidden 禁止访问，服务器拒绝请求
404 Not Found 找不到请求的资源
405 Method Not Allowed 不允许此请求方法
406 Not Acceptable 无法提供客户端可接受的内容
407 Proxy Authentication Required 需要代理认证
408 Request Timeout 请求超时
409 Conflict 请求与资源当前状态冲突
410 Gone 资源已永久移除
411 Length Required 需要指定内容长度
412 Precondition Failed 前置条件不满足
413 Content Too Large 请求内容过大
414 URI Too Long 请求地址过长
415 Unsupported Media Type 不支持该媒体类型
416 Range Not Satisfiable 无法满足请求的范围
417 Expectation Failed 无法满足预期条件
418 I'm a teapot 我是茶壶（保留彩蛋）
421 Misdirected Request 请求发往错误的服务器
422 Unprocessable Content 内容语义无法处理
423 Locked 资源已锁定
424 Failed Dependency 依赖操作失败
425 Too Early 请求过早
426 Upgrade Required 需要升级协议
428 Precondition Required 需要前置条件
429 Too Many Requests 请求过多，触发限流
431 Request Header Fields Too Large 请求头字段过大
451 Unavailable For Legal Reasons 因法律原因不可用
500 Internal Server Error 服务器内部错误
501 Not Implemented 功能未实现
502 Bad Gateway 网关收到无效的上游响应
503 Service Unavailable 服务暂不可用
504 Gateway Timeout 网关等待上游响应超时
505 HTTP Version Not Supported 不支持此协议版本
506 Variant Also Negotiates 内容协商配置错误
507 Insufficient Storage 存储空间不足
508 Loop Detected 检测到循环
510 Not Extended 未扩展（已废弃）
511 Network Authentication Required 需要网络认证`.split('\n')

export function http(work, status) {
  work.innerHTML = `<div class="lab-actions"><input type="search" aria-label="搜索状态码" class="lab-grow" placeholder="例如 404、超时、Not Found"><select aria-label="状态码分类"><option value="">全部状态码</option><option value="1">1xx 信息</option><option value="2">2xx 成功</option><option value="3">3xx 重定向</option><option value="4">4xx 客户端错误</option><option value="5">5xx 服务器错误</option></select></div><div id="lab-codes"></div>`
  const list = work.querySelector('#lab-codes')
  function search() {
    const term = work.querySelector('input').value.trim().toLowerCase()
    const group = work.querySelector('select').value
    const rows = codes.filter(line => line.startsWith(group) && line.toLowerCase().includes(term))
    list.innerHTML = rows.map(line => {
      const split = line.search(/[\u4e00-\u9fff]/)
      return `<div><b>${line.slice(0, 3)}</b><strong>${line.slice(4, split)}</strong><span>${line.slice(split)}</span></div>`
    }).join('')
    status(rows.length ? `共 ${rows.length} 条` : '没有匹配的状态码。')
  }
  work.oninput = search
  search()
}
