package petstore

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"path"
)

type StoreAPI interface {
	// GET /store/inventory
	GetInventory(ctx context.Context, options ...RequestOptions) (map[string]int32, error)
	// GET /store/inventory
	GetInventoryWithResponse(ctx context.Context, options ...RequestOptions) (map[string]int32, *http.Response, error)
	// POST /store/order
	PlaceOrder(ctx context.Context, body *Order, options ...RequestOptions) (*Order, error)
	// POST /store/order
	PlaceOrderWithResponse(ctx context.Context, body *Order, options ...RequestOptions) (*Order, *http.Response, error)
	// GET /store/order/{orderId}
	GetOrderById(ctx context.Context, orderId int64, options ...RequestOptions) (*Order, error)
	// GET /store/order/{orderId}
	GetOrderByIdWithResponse(ctx context.Context, orderId int64, options ...RequestOptions) (*Order, *http.Response, error)
	// DELETE /store/order/{orderId}
	DeleteOrder(ctx context.Context, orderId int64, options ...RequestOptions) error
	// DELETE /store/order/{orderId}
	DeleteOrderWithResponse(ctx context.Context, orderId int64, options ...RequestOptions) (*http.Response, error)
	// POST /shapes
	CreateShape(ctx context.Context, body *CreateShapeBody, options ...RequestOptions) (*CreateShapeResponse, error)
	// POST /shapes
	CreateShapeWithResponse(ctx context.Context, body *CreateShapeBody, options ...RequestOptions) (*CreateShapeResponse, *http.Response, error)
	// POST /measurements
	SubmitMeasurement(ctx context.Context, body *SubmitMeasurementBody, options ...RequestOptions) error
	// POST /measurements
	SubmitMeasurementWithResponse(ctx context.Context, body *SubmitMeasurementBody, options ...RequestOptions) (*http.Response, error)
}

type NetHTTPStoreAPI struct {
	client *APIClient
}

func NewNetHTTPStoreAPI(client *APIClient) *NetHTTPStoreAPI {
	return &NetHTTPStoreAPI{client: client}
}

// GET /store/inventory
func (a *NetHTTPStoreAPI) GetInventory(ctx context.Context, options ...RequestOptions) (result map[string]int32, err error) {
	opts := optionsOf(options)
	client := opts.Client
	if client == nil {
		client = a.client
	}
	if client == nil {
		err = Wrap(APIErrorKindTransport, errors.New("APIClient is nil"))
		return
	}
	baseURL := opts.BaseURL
	if baseURL == "" {
		baseURL = client.BaseURL
	}
	u, err := url.Parse(baseURL)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	u.Path = path.Join(u.Path, "store", "inventory")
	req, err := http.NewRequestWithContext(ctx, "GET", u.String(), nil)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	for _, name := range []string{"api_key"} {
		auth, ok := client.Auth[name]
		if ok {
			u = auth.Apply(req, u)
		}
	}
	req.URL = u
	for k, v := range opts.Headers {
		req.Header.Set(k, v)
	}
	opts.errorTypes = errorDecoders{"default": decodeAs[*Error]}
	return Execute[map[string]int32](client, req, opts)
}

// GET /store/inventory
func (a *NetHTTPStoreAPI) GetInventoryWithResponse(ctx context.Context, options ...RequestOptions) (result map[string]int32, resp *http.Response, err error) {
	opts := optionsOf(options)
	client := opts.Client
	if client == nil {
		client = a.client
	}
	if client == nil {
		err = Wrap(APIErrorKindTransport, errors.New("APIClient is nil"))
		return
	}
	baseURL := opts.BaseURL
	if baseURL == "" {
		baseURL = client.BaseURL
	}
	u, err := url.Parse(baseURL)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	u.Path = path.Join(u.Path, "store", "inventory")
	req, err := http.NewRequestWithContext(ctx, "GET", u.String(), nil)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	for _, name := range []string{"api_key"} {
		auth, ok := client.Auth[name]
		if ok {
			u = auth.Apply(req, u)
		}
	}
	req.URL = u
	for k, v := range opts.Headers {
		req.Header.Set(k, v)
	}
	opts.errorTypes = errorDecoders{"default": decodeAs[*Error]}
	return ExecuteWithResponse[map[string]int32](client, req, opts)
}

// POST /store/order
func (a *NetHTTPStoreAPI) PlaceOrder(ctx context.Context, body *Order, options ...RequestOptions) (result *Order, err error) {
	opts := optionsOf(options)
	client := opts.Client
	if client == nil {
		client = a.client
	}
	if client == nil {
		err = Wrap(APIErrorKindTransport, errors.New("APIClient is nil"))
		return
	}
	baseURL := opts.BaseURL
	if baseURL == "" {
		baseURL = client.BaseURL
	}
	u, err := url.Parse(baseURL)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	u.Path = path.Join(u.Path, "store", "order")
	req, err := http.NewRequestWithContext(ctx, "POST", u.String(), nil)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	payload, err := json.Marshal(body)
	if err != nil {
		err = Wrap(APIErrorKindEncoding, err)
		return
	}
	req.Body = io.NopCloser(bytes.NewReader(payload))
	req.ContentLength = int64(len(payload))
	req.Header.Set("Content-Type", "application/json")
	for k, v := range opts.Headers {
		req.Header.Set(k, v)
	}
	opts.errorTypes = errorDecoders{"default": decodeAs[*Error]}
	return Execute[*Order](client, req, opts)
}

// POST /store/order
func (a *NetHTTPStoreAPI) PlaceOrderWithResponse(ctx context.Context, body *Order, options ...RequestOptions) (result *Order, resp *http.Response, err error) {
	opts := optionsOf(options)
	client := opts.Client
	if client == nil {
		client = a.client
	}
	if client == nil {
		err = Wrap(APIErrorKindTransport, errors.New("APIClient is nil"))
		return
	}
	baseURL := opts.BaseURL
	if baseURL == "" {
		baseURL = client.BaseURL
	}
	u, err := url.Parse(baseURL)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	u.Path = path.Join(u.Path, "store", "order")
	req, err := http.NewRequestWithContext(ctx, "POST", u.String(), nil)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	payload, err := json.Marshal(body)
	if err != nil {
		err = Wrap(APIErrorKindEncoding, err)
		return
	}
	req.Body = io.NopCloser(bytes.NewReader(payload))
	req.ContentLength = int64(len(payload))
	req.Header.Set("Content-Type", "application/json")
	for k, v := range opts.Headers {
		req.Header.Set(k, v)
	}
	opts.errorTypes = errorDecoders{"default": decodeAs[*Error]}
	return ExecuteWithResponse[*Order](client, req, opts)
}

// GET /store/order/{orderId}
func (a *NetHTTPStoreAPI) GetOrderById(ctx context.Context, orderId int64, options ...RequestOptions) (result *Order, err error) {
	opts := optionsOf(options)
	client := opts.Client
	if client == nil {
		client = a.client
	}
	if client == nil {
		err = Wrap(APIErrorKindTransport, errors.New("APIClient is nil"))
		return
	}
	baseURL := opts.BaseURL
	if baseURL == "" {
		baseURL = client.BaseURL
	}
	u, err := url.Parse(baseURL)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	u.Path = path.Join(u.Path, "store", "order", url.PathEscape(fmt.Sprint(orderId)))
	req, err := http.NewRequestWithContext(ctx, "GET", u.String(), nil)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	for k, v := range opts.Headers {
		req.Header.Set(k, v)
	}
	opts.errorTypes = errorDecoders{"default": decodeAs[*Error]}
	return Execute[*Order](client, req, opts)
}

// GET /store/order/{orderId}
func (a *NetHTTPStoreAPI) GetOrderByIdWithResponse(ctx context.Context, orderId int64, options ...RequestOptions) (result *Order, resp *http.Response, err error) {
	opts := optionsOf(options)
	client := opts.Client
	if client == nil {
		client = a.client
	}
	if client == nil {
		err = Wrap(APIErrorKindTransport, errors.New("APIClient is nil"))
		return
	}
	baseURL := opts.BaseURL
	if baseURL == "" {
		baseURL = client.BaseURL
	}
	u, err := url.Parse(baseURL)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	u.Path = path.Join(u.Path, "store", "order", url.PathEscape(fmt.Sprint(orderId)))
	req, err := http.NewRequestWithContext(ctx, "GET", u.String(), nil)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	for k, v := range opts.Headers {
		req.Header.Set(k, v)
	}
	opts.errorTypes = errorDecoders{"default": decodeAs[*Error]}
	return ExecuteWithResponse[*Order](client, req, opts)
}

// DELETE /store/order/{orderId}
func (a *NetHTTPStoreAPI) DeleteOrder(ctx context.Context, orderId int64, options ...RequestOptions) (err error) {
	opts := optionsOf(options)
	client := opts.Client
	if client == nil {
		client = a.client
	}
	if client == nil {
		err = Wrap(APIErrorKindTransport, errors.New("APIClient is nil"))
		return
	}
	baseURL := opts.BaseURL
	if baseURL == "" {
		baseURL = client.BaseURL
	}
	u, err := url.Parse(baseURL)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	u.Path = path.Join(u.Path, "store", "order", url.PathEscape(fmt.Sprint(orderId)))
	req, err := http.NewRequestWithContext(ctx, "DELETE", u.String(), nil)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	for k, v := range opts.Headers {
		req.Header.Set(k, v)
	}
	opts.errorTypes = errorDecoders{"default": decodeAs[*Error]}
	return ExecuteUnit(client, req, opts)
}

// DELETE /store/order/{orderId}
func (a *NetHTTPStoreAPI) DeleteOrderWithResponse(ctx context.Context, orderId int64, options ...RequestOptions) (resp *http.Response, err error) {
	opts := optionsOf(options)
	client := opts.Client
	if client == nil {
		client = a.client
	}
	if client == nil {
		err = Wrap(APIErrorKindTransport, errors.New("APIClient is nil"))
		return
	}
	baseURL := opts.BaseURL
	if baseURL == "" {
		baseURL = client.BaseURL
	}
	u, err := url.Parse(baseURL)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	u.Path = path.Join(u.Path, "store", "order", url.PathEscape(fmt.Sprint(orderId)))
	req, err := http.NewRequestWithContext(ctx, "DELETE", u.String(), nil)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	for k, v := range opts.Headers {
		req.Header.Set(k, v)
	}
	opts.errorTypes = errorDecoders{"default": decodeAs[*Error]}
	return ExecuteUnitWithResponse(client, req, opts)
}

// POST /shapes
func (a *NetHTTPStoreAPI) CreateShape(ctx context.Context, body *CreateShapeBody, options ...RequestOptions) (result *CreateShapeResponse, err error) {
	opts := optionsOf(options)
	client := opts.Client
	if client == nil {
		client = a.client
	}
	if client == nil {
		err = Wrap(APIErrorKindTransport, errors.New("APIClient is nil"))
		return
	}
	baseURL := opts.BaseURL
	if baseURL == "" {
		baseURL = client.BaseURL
	}
	u, err := url.Parse(baseURL)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	u.Path = path.Join(u.Path, "shapes")
	req, err := http.NewRequestWithContext(ctx, "POST", u.String(), nil)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	payload, err := json.Marshal(body)
	if err != nil {
		err = Wrap(APIErrorKindEncoding, err)
		return
	}
	req.Body = io.NopCloser(bytes.NewReader(payload))
	req.ContentLength = int64(len(payload))
	req.Header.Set("Content-Type", "application/json")
	for k, v := range opts.Headers {
		req.Header.Set(k, v)
	}
	return Execute[*CreateShapeResponse](client, req, opts)
}

// POST /shapes
func (a *NetHTTPStoreAPI) CreateShapeWithResponse(ctx context.Context, body *CreateShapeBody, options ...RequestOptions) (result *CreateShapeResponse, resp *http.Response, err error) {
	opts := optionsOf(options)
	client := opts.Client
	if client == nil {
		client = a.client
	}
	if client == nil {
		err = Wrap(APIErrorKindTransport, errors.New("APIClient is nil"))
		return
	}
	baseURL := opts.BaseURL
	if baseURL == "" {
		baseURL = client.BaseURL
	}
	u, err := url.Parse(baseURL)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	u.Path = path.Join(u.Path, "shapes")
	req, err := http.NewRequestWithContext(ctx, "POST", u.String(), nil)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	payload, err := json.Marshal(body)
	if err != nil {
		err = Wrap(APIErrorKindEncoding, err)
		return
	}
	req.Body = io.NopCloser(bytes.NewReader(payload))
	req.ContentLength = int64(len(payload))
	req.Header.Set("Content-Type", "application/json")
	for k, v := range opts.Headers {
		req.Header.Set(k, v)
	}
	return ExecuteWithResponse[*CreateShapeResponse](client, req, opts)
}

// POST /measurements
func (a *NetHTTPStoreAPI) SubmitMeasurement(ctx context.Context, body *SubmitMeasurementBody, options ...RequestOptions) (err error) {
	opts := optionsOf(options)
	client := opts.Client
	if client == nil {
		client = a.client
	}
	if client == nil {
		err = Wrap(APIErrorKindTransport, errors.New("APIClient is nil"))
		return
	}
	baseURL := opts.BaseURL
	if baseURL == "" {
		baseURL = client.BaseURL
	}
	u, err := url.Parse(baseURL)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	u.Path = path.Join(u.Path, "measurements")
	req, err := http.NewRequestWithContext(ctx, "POST", u.String(), nil)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	payload, err := json.Marshal(body)
	if err != nil {
		err = Wrap(APIErrorKindEncoding, err)
		return
	}
	req.Body = io.NopCloser(bytes.NewReader(payload))
	req.ContentLength = int64(len(payload))
	req.Header.Set("Content-Type", "application/json")
	for k, v := range opts.Headers {
		req.Header.Set(k, v)
	}
	return ExecuteUnit(client, req, opts)
}

// POST /measurements
func (a *NetHTTPStoreAPI) SubmitMeasurementWithResponse(ctx context.Context, body *SubmitMeasurementBody, options ...RequestOptions) (resp *http.Response, err error) {
	opts := optionsOf(options)
	client := opts.Client
	if client == nil {
		client = a.client
	}
	if client == nil {
		err = Wrap(APIErrorKindTransport, errors.New("APIClient is nil"))
		return
	}
	baseURL := opts.BaseURL
	if baseURL == "" {
		baseURL = client.BaseURL
	}
	u, err := url.Parse(baseURL)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	u.Path = path.Join(u.Path, "measurements")
	req, err := http.NewRequestWithContext(ctx, "POST", u.String(), nil)
	if err != nil {
		err = Wrap(APIErrorKindTransport, err)
		return
	}
	payload, err := json.Marshal(body)
	if err != nil {
		err = Wrap(APIErrorKindEncoding, err)
		return
	}
	req.Body = io.NopCloser(bytes.NewReader(payload))
	req.ContentLength = int64(len(payload))
	req.Header.Set("Content-Type", "application/json")
	for k, v := range opts.Headers {
		req.Header.Set(k, v)
	}
	return ExecuteUnitWithResponse(client, req, opts)
}
